package com.foodflow.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "food_categories",
        uniqueConstraints = @UniqueConstraint(name = "uk_food_categories_name", columnNames = "name"))
public class FoodCategory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 80)
    private String name;

    public FoodCategory() {}

    public FoodCategory(String name) {
        this.name = name;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
}