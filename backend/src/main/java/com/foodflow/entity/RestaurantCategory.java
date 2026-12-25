package com.foodflow.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "restaurant_categories",
        uniqueConstraints = @UniqueConstraint(name = "uk_restaurant_categories_name", columnNames = "name"))
public class RestaurantCategory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 80)
    private String name;

    public RestaurantCategory() {}

    public RestaurantCategory(String name) {
        this.name = name;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
}