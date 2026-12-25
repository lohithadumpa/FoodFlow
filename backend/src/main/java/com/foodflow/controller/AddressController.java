package com.foodflow.controller;

import com.foodflow.dto.UserDtos;
import com.foodflow.security.UserPrincipal;
import com.foodflow.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/addresses")
@Tag(name = "Addresses", description = "Saved delivery addresses for customers")
public class AddressController {

    private final UserService userService;

    public AddressController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    @Operation(summary = "List my saved addresses")
    public List<UserDtos.AddressResponse> list(@AuthenticationPrincipal UserPrincipal principal) {
        return userService.listAddresses(principal.id());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Add a delivery address")
    public UserDtos.AddressResponse create(@AuthenticationPrincipal UserPrincipal principal,
                                           @Valid @RequestBody UserDtos.AddressRequest req) {
        return userService.createAddress(principal.id(), req);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update one of my addresses")
    public UserDtos.AddressResponse update(@AuthenticationPrincipal UserPrincipal principal,
                                           @PathVariable Long id,
                                           @Valid @RequestBody UserDtos.AddressRequest req) {
        return userService.updateAddress(principal.id(), id, req);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Delete one of my addresses")
    public void delete(@AuthenticationPrincipal UserPrincipal principal, @PathVariable Long id) {
        userService.deleteAddress(principal.id(), id);
    }
}
