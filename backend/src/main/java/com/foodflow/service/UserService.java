package com.foodflow.service;

import com.foodflow.dto.UserDtos;
import com.foodflow.entity.Address;
import com.foodflow.entity.User;
import com.foodflow.exception.ConflictException;
import com.foodflow.exception.ResourceNotFoundException;
import com.foodflow.mapper.EntityMapper;
import com.foodflow.repository.AddressRepository;
import com.foodflow.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final AddressRepository addressRepository;
    private final EntityMapper mapper;

    public UserService(UserRepository userRepository, AddressRepository addressRepository, EntityMapper mapper) {
        this.userRepository = userRepository;
        this.addressRepository = addressRepository;
        this.mapper = mapper;
    }

    @Transactional(readOnly = true)
    public UserDtos.UserResponse getProfile(Long userId) {
        return mapper.toUserResponse(getUser(userId));
    }

    @Transactional
    public UserDtos.UserResponse updateProfile(Long userId, UserDtos.UpdateProfileRequest req) {
        User user = getUser(userId);
        String newEmail = req.email().trim().toLowerCase();

        if (!user.getEmail().equalsIgnoreCase(newEmail) && userRepository.existsByEmailIgnoreCase(newEmail)) {
            throw new ConflictException("This email is already in use by another account.");
        }

        user.setName(req.name().trim());
        user.setEmail(newEmail);
        user.setPhone(req.phone() != null ? req.phone().trim() : null);
        userRepository.save(user);
        return mapper.toUserResponse(user);
    }

    // ---------------- Addresses (customer) ----------------

    @Transactional(readOnly = true)
    public List<UserDtos.AddressResponse> listAddresses(Long userId) {
        return addressRepository.findByUserIdOrderByDefaultAddressDescIdAsc(userId)
                .stream().map(mapper::toAddressResponse).toList();
    }

    @Transactional
    public UserDtos.AddressResponse createAddress(Long userId, UserDtos.AddressRequest req) {
        User user = getUser(userId);
        List<Address> existing = addressRepository.findByUserIdOrderByDefaultAddressDescIdAsc(userId);
        boolean makeDefault = Boolean.TRUE.equals(req.isDefault()) || existing.isEmpty();

        if (makeDefault) {
            existing.forEach(a -> a.setDefaultAddress(false));
            addressRepository.saveAll(existing);
        }

        Address address = new Address();
        address.setUser(user);
        applyAddressFields(address, req);
        address.setDefaultAddress(makeDefault);
        addressRepository.save(address);
        return mapper.toAddressResponse(address);
    }

    @Transactional
    public UserDtos.AddressResponse updateAddress(Long userId, Long addressId, UserDtos.AddressRequest req) {
        Address address = addressRepository.findByIdAndUserId(addressId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Address not found."));

        boolean makeDefault = Boolean.TRUE.equals(req.isDefault());
        if (makeDefault) {
            List<Address> all = addressRepository.findByUserIdOrderByDefaultAddressDescIdAsc(userId);
            all.forEach(a -> a.setDefaultAddress(false));
            addressRepository.saveAll(all);
        }

        applyAddressFields(address, req);
        if (makeDefault) {
            address.setDefaultAddress(true);
        }
        addressRepository.save(address);
        return mapper.toAddressResponse(address);
    }

    @Transactional
    public void deleteAddress(Long userId, Long addressId) {
        Address address = addressRepository.findByIdAndUserId(addressId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Address not found."));
        boolean wasDefault = address.isDefaultAddress();
        addressRepository.delete(address);
        addressRepository.flush();

        if (wasDefault) {
            addressRepository.findFirstByUserIdAndDefaultAddressTrue(userId).orElse(null);
            List<Address> remaining = addressRepository.findByUserIdOrderByDefaultAddressDescIdAsc(userId);
            if (!remaining.isEmpty()) {
                Address first = remaining.get(0);
                first.setDefaultAddress(true);
                addressRepository.save(first);
            }
        }
    }

    private void applyAddressFields(Address address, UserDtos.AddressRequest req) {
        address.setLabel(req.label() != null && !req.label().isBlank() ? req.label().trim() : "Home");
        address.setAddressLine(req.address().trim());
        address.setCity(req.city().trim());
        address.setPincode(req.pincode() != null ? req.pincode().trim() : null);
        address.setPhone(req.phone() != null ? req.phone().trim() : null);
    }

    private User getUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
    }
}