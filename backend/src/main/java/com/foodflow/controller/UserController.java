package com.foodflow.controller;

import com.foodflow.dto.UserDtos;
import com.foodflow.security.UserPrincipal;
import com.foodflow.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
@Tag(name = "Profile", description = "Current user profile management (any authenticated role)")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/me")
    @Operation(summary = "Get my profile")
    public UserDtos.UserResponse getProfile(@AuthenticationPrincipal UserPrincipal principal) {
        return userService.getProfile(principal.id());
    }

    @PutMapping("/me")
    @Operation(summary = "Update my profile")
    public UserDtos.UserResponse updateProfile(@AuthenticationPrincipal UserPrincipal principal,
                                               @Valid @RequestBody UserDtos.UpdateProfileRequest req) {
        return userService.updateProfile(principal.id(), req);
    }
}
