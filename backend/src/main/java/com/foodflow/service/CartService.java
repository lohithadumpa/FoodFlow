package com.foodflow.service;

import com.foodflow.dto.CartDtos;
import com.foodflow.entity.Cart;
import com.foodflow.entity.CartItem;
import com.foodflow.entity.FoodItem;
import com.foodflow.entity.Restaurant;
import com.foodflow.enums.RestaurantStatus;
import com.foodflow.exception.BadRequestException;
import com.foodflow.exception.ConflictException;
import com.foodflow.exception.ResourceNotFoundException;
import com.foodflow.repository.CartItemRepository;
import com.foodflow.repository.CartRepository;
import com.foodflow.repository.FoodItemRepository;
import com.foodflow.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

@Service
public class CartService {

    private static final int MAX_QUANTITY = 50;

    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final FoodItemRepository foodItemRepository;
    private final UserRepository userRepository;
    private final BigDecimal taxRate;

    public CartService(CartRepository cartRepository,
                       CartItemRepository cartItemRepository,
                       FoodItemRepository foodItemRepository,
                       UserRepository userRepository,
                       @Value("${app.order.tax-rate}") BigDecimal taxRate) {
        this.cartRepository = cartRepository;
        this.cartItemRepository = cartItemRepository;
        this.foodItemRepository = foodItemRepository;
        this.userRepository = userRepository;
        this.taxRate = taxRate;
    }

    @Transactional
    public CartDtos.CartResponse getCart(Long userId) {
        return toResponse(getOrCreateCart(userId));
    }

    @Transactional
    public CartDtos.CartResponse addItem(Long userId, CartDtos.AddToCartRequest req) {
        int quantity = req.quantity() == null ? 1 : req.quantity();

        FoodItem food = foodItemRepository.findById(req.foodItemId())
                .orElseThrow(() -> new ResourceNotFoundException("Food item not found."));
        if (!food.isAvailable()) {
            throw new BadRequestException("\"" + food.getName() + "\" is currently unavailable.");
        }
        if (food.getRestaurant().getStatus() != RestaurantStatus.APPROVED) {
            throw new BadRequestException("This restaurant is not accepting orders right now.");
        }

        Cart cart = getOrCreateCart(userId);
        Long foodRestaurantId = food.getRestaurant().getId();

        if (cart.getRestaurant() != null && !cart.getRestaurant().getId().equals(foodRestaurantId)) {
            if (!cart.getItems().isEmpty()) {
                throw new ConflictException("Your cart contains items from " + cart.getRestaurant().getName()
                        + ". Only one restaurant per order is allowed — clear your cart to add items from "
                        + food.getRestaurant().getName() + ".");
            }
            cart.setRestaurant(food.getRestaurant());
        }

        Optional<CartItem> existing = cart.getItems().stream()
                .filter(ci -> ci.getFoodItem().getId().equals(food.getId()))
                .findFirst();

        if (existing.isPresent()) {
            int newQuantity = existing.get().getQuantity() + quantity;
            if (newQuantity > MAX_QUANTITY) {
                throw new BadRequestException("Maximum quantity per item is " + MAX_QUANTITY + ".");
            }
            existing.get().setQuantity(newQuantity);
        } else {
            CartItem item = new CartItem();
            item.setCart(cart);
            item.setFoodItem(food);
            item.setQuantity(quantity);
            cart.getItems().add(item);
        }

        if (cart.getRestaurant() == null) {
            cart.setRestaurant(food.getRestaurant());
        }
        cartRepository.save(cart);
        return toResponse(cart);
    }

    @Transactional
    public CartDtos.CartResponse updateQuantity(Long userId, Long itemId, CartDtos.UpdateQuantityRequest req) {
        CartItem item = cartItemRepository.findByIdAndCartCustomerId(itemId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Cart item not found."));
        item.setQuantity(req.quantity());
        cartItemRepository.save(item);

        Cart cart = cartRepository.findByCustomerId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Cart not found."));
        return toResponse(cart);
    }

    @Transactional
    public CartDtos.CartResponse removeItem(Long userId, Long itemId) {
        Cart cart = cartRepository.findByCustomerId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Cart not found."));

        boolean removed = cart.getItems().removeIf(ci -> ci.getId() != null && ci.getId().equals(itemId));
        if (!removed) {
            throw new ResourceNotFoundException("Cart item not found.");
        }
        if (cart.getItems().isEmpty()) {
            cart.setRestaurant(null);
        }
        cartRepository.saveAndFlush(cart);
        return toResponse(cart);
    }

    @Transactional
    public CartDtos.CartResponse clearCart(Long userId) {
        Cart cart = getOrCreateCart(userId);
        cart.getItems().clear();
        cart.setRestaurant(null);
        cartRepository.saveAndFlush(cart);
        return toResponse(cart);
    }

    private Cart getOrCreateCart(Long userId) {
        return cartRepository.findByCustomerId(userId).orElseGet(() -> {
            Cart cart = new Cart();
            cart.setCustomer(userRepository.getReferenceById(userId));
            return cartRepository.save(cart);
        });
    }

    private CartDtos.CartResponse toResponse(Cart cart) {
        List<CartItem> sorted = cart.getItems().stream()
                .sorted(Comparator.comparing(CartItem::getId, Comparator.nullsLast(Comparator.naturalOrder())))
                .toList();

        List<CartDtos.CartItemResponse> itemDtos = sorted.stream().map(ci -> {
            FoodItem f = ci.getFoodItem();
            BigDecimal lineTotal = f.getPrice()
                    .multiply(BigDecimal.valueOf(ci.getQuantity()))
                    .setScale(2, RoundingMode.HALF_UP);
            return new CartDtos.CartItemResponse(
                    ci.getId(), f.getId(), f.getName(), f.getImageUrl(), f.getPrice(),
                    ci.getQuantity(), lineTotal, f.isAvailable(), f.getRestaurant().getId());
        }).toList();

        BigDecimal subtotal = itemDtos.stream()
                .map(CartDtos.CartItemResponse::lineTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);
        int totalItems = itemDtos.stream().mapToInt(CartDtos.CartItemResponse::quantity).sum();

        Restaurant restaurant = cart.getRestaurant();
        BigDecimal deliveryFee = (restaurant != null && !itemDtos.isEmpty())
                ? restaurant.getDeliveryFee().setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        BigDecimal tax = subtotal.multiply(taxRate).setScale(2, RoundingMode.HALF_UP);
        BigDecimal total = subtotal.add(deliveryFee).add(tax).setScale(2, RoundingMode.HALF_UP);

        return new CartDtos.CartResponse(
                cart.getId(),
                restaurant != null ? restaurant.getId() : null,
                restaurant != null ? restaurant.getName() : null,
                itemDtos,
                subtotal,
                deliveryFee,
                tax,
                total,
                totalItems
        );
    }
}