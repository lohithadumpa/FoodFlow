package com.foodflow.service;

import com.foodflow.dto.RestaurantDtos;
import com.foodflow.entity.Favorite;
import com.foodflow.entity.FoodItem;
import com.foodflow.exception.ResourceNotFoundException;
import com.foodflow.mapper.EntityMapper;
import com.foodflow.repository.FavoriteRepository;
import com.foodflow.repository.FoodItemRepository;
import com.foodflow.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class FavoriteService {

    private final FavoriteRepository favoriteRepository;
    private final FoodItemRepository foodItemRepository;
    private final UserRepository userRepository;
    private final EntityMapper mapper;

    public FavoriteService(FavoriteRepository favoriteRepository,
                           FoodItemRepository foodItemRepository,
                           UserRepository userRepository,
                           EntityMapper mapper) {
        this.favoriteRepository = favoriteRepository;
        this.foodItemRepository = foodItemRepository;
        this.userRepository = userRepository;
        this.mapper = mapper;
    }

    @Transactional(readOnly = true)
    public List<RestaurantDtos.FoodItemResponse> list(Long userId) {
        return favoriteRepository.findByUserIdOrderByIdDesc(userId).stream()
                .map(f -> mapper.toFoodItemResponse(f.getFoodItem()))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<Long> ids(Long userId) {
        return favoriteRepository.findByUserIdOrderByIdDesc(userId).stream()
                .map(f -> f.getFoodItem().getId())
                .toList();
    }

    @Transactional
    public List<Long> add(Long userId, Long foodItemId) {
        FoodItem food = foodItemRepository.findById(foodItemId)
                .orElseThrow(() -> new ResourceNotFoundException("Food item not found."));
        if (!favoriteRepository.existsByUserIdAndFoodItemId(userId, foodItemId)) {
            Favorite favorite = new Favorite();
            favorite.setUser(userRepository.getReferenceById(userId));
            favorite.setFoodItem(food);
            favoriteRepository.save(favorite);
        }
        return ids(userId);
    }

    @Transactional
    public List<Long> remove(Long userId, Long foodItemId) {
        Favorite favorite = favoriteRepository.findByUserIdAndFoodItemId(userId, foodItemId)
                .orElseThrow(() -> new ResourceNotFoundException("Favorite not found."));
        favoriteRepository.delete(favorite);
        return ids(userId);
    }
}
