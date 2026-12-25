package com.foodflow.service;

import com.foodflow.dto.AuthDtos;
import com.foodflow.dto.UserDtos;
import com.foodflow.entity.Restaurant;
import com.foodflow.entity.User;
import com.foodflow.enums.RestaurantStatus;
import com.foodflow.enums.Role;
import com.foodflow.exception.BadRequestException;
import com.foodflow.exception.ConflictException;
import com.foodflow.exception.ForbiddenException;
import com.foodflow.exception.ResourceNotFoundException;
import com.foodflow.exception.UnauthorizedException;
import com.foodflow.mapper.EntityMapper;
import com.foodflow.repository.RestaurantRepository;
import com.foodflow.repository.UserRepository;
import com.foodflow.security.JwtService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final RestaurantRepository restaurantRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final EntityMapper mapper;

    public AuthService(UserRepository userRepository,
                       RestaurantRepository restaurantRepository,
                       PasswordEncoder passwordEncoder,
                       JwtService jwtService,
                       EntityMapper mapper) {
        this.userRepository = userRepository;
        this.restaurantRepository = restaurantRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.mapper = mapper;
    }

    @Transactional
    public UserDtos.UserResponse register(AuthDtos.RegisterRequest req) {
        if (req.role() == Role.ADMIN) {
            throw new ForbiddenException("Admin accounts cannot be created through public registration.");
        }

        String email = req.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("This email is already registered.");
        }

        if (req.role() == Role.RESTAURANT_OWNER
                && (req.restaurantName() == null || req.restaurantName().isBlank())) {
            throw new BadRequestException("Restaurant name is required for restaurant owner registration.");
        }

        User user = new User();
        user.setName(req.name().trim());
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(req.password()));
        user.setPhone(req.phone() != null ? req.phone().trim() : null);
        user.setRole(req.role());
        user.setActive(true);
        userRepository.save(user);

        if (req.role() == Role.RESTAURANT_OWNER) {
            Restaurant restaurant = new Restaurant();
            restaurant.setOwner(user);
            restaurant.setName(req.restaurantName().trim());
            restaurant.setDescription(req.cuisine() != null ? "Serving delicious " + req.cuisine() : null);
            restaurant.setCuisine(req.cuisine() != null ? req.cuisine().trim() : null);
            restaurant.setAddress(req.address() != null ? req.address().trim() : null);
            restaurant.setCity(req.city() != null ? req.city().trim() : null);
            restaurant.setPhone(req.phone() != null ? req.phone().trim() : null);
            restaurant.setDeliveryFee(req.deliveryFee() != null ? req.deliveryFee() : new BigDecimal("30.00"));
            restaurant.setDeliveryTimeMinutes(req.deliveryTimeMinutes() != null ? req.deliveryTimeMinutes() : 30);
            restaurant.setImageUrl(req.imageUrl() != null ? req.imageUrl().trim() : null);
            restaurant.setAvgRating(new BigDecimal("4.0"));
            restaurant.setStatus(RestaurantStatus.PENDING);
            restaurantRepository.save(restaurant);
        }

        return mapper.toUserResponse(user);
    }

    @Transactional(readOnly = true)
    public AuthDtos.AuthResponse login(AuthDtos.LoginRequest req) {
        User user = userRepository.findByEmailIgnoreCase(req.email().trim())
                .orElseThrow(() -> new UnauthorizedException("Invalid email or password."));

        if (!passwordEncoder.matches(req.password(), user.getPassword())) {
            throw new UnauthorizedException("Invalid email or password.");
        }
        if (!user.isActive()) {
            throw new ForbiddenException("Your account has been deactivated. Please contact support.");
        }

        String token = jwtService.generateToken(user);
        return new AuthDtos.AuthResponse(token, mapper.toUserResponse(user));
    }

    @Transactional(readOnly = true)
    public UserDtos.UserResponse getById(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        return mapper.toUserResponse(user);
    }
}