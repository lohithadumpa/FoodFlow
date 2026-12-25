package com.foodflow.config;

import com.foodflow.entity.*;
import com.foodflow.enums.RestaurantStatus;
import com.foodflow.enums.Role;
import com.foodflow.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.Map;

/**
 * Seeds demo categories, accounts, restaurants, menus and sample addresses on first run
 * (only when the database has no users yet). Safe to re-run.
 */
@Component
public class DataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    private final UserRepository userRepository;
    private final RestaurantRepository restaurantRepository;
    private final RestaurantCategoryRepository restaurantCategoryRepository;
    private final FoodCategoryRepository foodCategoryRepository;
    private final FoodItemRepository foodItemRepository;
    private final AddressRepository addressRepository;
    private final PasswordEncoder passwordEncoder;
    private final String adminEmail;
    private final String adminPassword;

    private final Map<String, RestaurantCategory> restaurantCategories = new HashMap<>();
    private final Map<String, FoodCategory> foodCategories = new HashMap<>();

    public DataSeeder(UserRepository userRepository,
                      RestaurantRepository restaurantRepository,
                      RestaurantCategoryRepository restaurantCategoryRepository,
                      FoodCategoryRepository foodCategoryRepository,
                      FoodItemRepository foodItemRepository,
                      AddressRepository addressRepository,
                      PasswordEncoder passwordEncoder,
                      @Value("${app.seed.admin-email}") String adminEmail,
                      @Value("${app.seed.admin-password}") String adminPassword) {
        this.userRepository = userRepository;
        this.restaurantRepository = restaurantRepository;
        this.restaurantCategoryRepository = restaurantCategoryRepository;
        this.foodCategoryRepository = foodCategoryRepository;
        this.foodItemRepository = foodItemRepository;
        this.addressRepository = addressRepository;
        this.passwordEncoder = passwordEncoder;
        this.adminEmail = adminEmail;
        this.adminPassword = adminPassword;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (userRepository.count() > 0) {
            log.info("Database already contains users; skipping demo seed.");
            return;
        }

        log.info("Seeding FoodFlow demo data...");

        // Categories
        for (String name : new String[]{"Biryani", "Pizza", "Burgers", "South Indian", "Multi-Cuisine", "Desserts & Beverages"}) {
            restaurantCategories.put(name, restaurantCategoryRepository.save(new RestaurantCategory(name)));
        }
        for (String name : new String[]{"Biryani", "Pizza", "Burgers", "South Indian", "Snacks", "Main Course", "Desserts", "Beverages"}) {
            foodCategories.put(name, foodCategoryRepository.save(new FoodCategory(name)));
        }

        // Accounts
        User admin = createUser("FoodFlow Admin", adminEmail, adminPassword, "9000000001", Role.ADMIN);
        User customer = createUser("Aarav Sharma", "customer@foodflow.com", "Customer@123", "9876543210", Role.CUSTOMER);
        createUser("Priya Verma", "priya@foodflow.com", "Customer@123", "9876543211", Role.CUSTOMER);

        User owner1 = createUser("Rahul Mehta", "owner@foodflow.com", "Owner@123", "9811111111", Role.RESTAURANT_OWNER);
        User owner2 = createUser("Sneha Iyer", "owner2@foodflow.com", "Owner@123", "9822222222", Role.RESTAURANT_OWNER);
        User owner3 = createUser("Vikram Singh", "owner3@foodflow.com", "Owner@123", "9833333333", Role.RESTAURANT_OWNER);
        User owner4 = createUser("Ananya Rao", "owner4@foodflow.com", "Owner@123", "9844444444", Role.RESTAURANT_OWNER);

        createUser("Ravi Kumar", "delivery@foodflow.com", "Delivery@123", "9765432101", Role.DELIVERY_PARTNER);
        createUser("Suresh Patil", "delivery2@foodflow.com", "Delivery@123", "9765432102", Role.DELIVERY_PARTNER);

        // Restaurants
        Restaurant paradise = createRestaurant(owner1, "Paradise Biryani House", "Biryani",
                "Slow-cooked Hyderabadi dum biryanis and rich curries, made fresh every day.",
                "Hyderabadi • Biryani", img("1517248135467-4c7edcad34c4"),
                "12 Banjara Hills Road", "Hyderabad", "040-23456789", "35.00", 35, "4.6", RestaurantStatus.APPROVED);

        Restaurant bellaNapoli = createRestaurant(owner2, "Bella Napoli Pizzeria", "Pizza",
                "Wood-fired Neapolitan pizzas, creamy pastas and Italian desserts.",
                "Italian • Pizza", img("1555396273-367ea4eb4db5"),
                "45 Indiranagar 100ft Road", "Bengaluru", "080-23456789", "40.00", 30, "4.5", RestaurantStatus.APPROVED);

        Restaurant smashGrill = createRestaurant(owner3, "Smash & Grill Burger Co.", "Burgers",
                "Juicy hand-smashed patties, loaded sides and thick milkshakes.",
                "American • Burgers", img("1552566626-52f8b828add9"),
                "88 Linking Road, Bandra", "Mumbai", "022-23456789", "30.00", 25, "4.4", RestaurantStatus.APPROVED);

        // Pending registration for the admin approval workflow
        Restaurant madrasTiffin = createRestaurant(owner4, "Madras Tiffin Express", "South Indian",
                "Crispy dosas, fluffy idlis and authentic filter coffee from Chennai.",
                "South Indian • Tiffin", img("1585937421612-70a008356fbe"),
                "21 Anna Nagar Main Road", "Chennai", "044-23456789", "25.00", 30, "4.3", RestaurantStatus.PENDING);

        // Paradise menu
        createFood(paradise, "Hyderabadi Chicken Dum Biryani", "Biryani", "349.00",
                "Slow-cooked basmati rice layered with tender chicken, saffron and fried onions.", img("1563379091339-03b21ab4a4f8"));
        createFood(paradise, "Mutton Biryani", "Biryani", "429.00",
                "Fragrant long-grain rice with slow-cooked mutton, whole spices and mint.", img("1633945274405-b6c8069047b0"));
        createFood(paradise, "Veg Dum Biryani", "Biryani", "279.00",
                "Aromatic rice layered with seasonal vegetables, herbs and saffron.", img("1596792271596-fb0f1be3e1e5"));
        createFood(paradise, "Chicken 65", "Snacks", "249.00",
                "Crispy, spicy Hyderabadi fried chicken bites with curry leaves.", img("1562967914-608f82629710"));
        createFood(paradise, "Butter Chicken", "Main Course", "329.00",
                "Tandoori chicken simmered in a silky tomato-butter gravy.", img("1603894584373-5ac82b2ae398"));
        createFood(paradise, "Double Ka Meetha", "Desserts", "149.00",
                "Classic Hyderabadi bread pudding with saffron, milk and dry fruits.", img("1551024506-0bccd828d307"));
        createFood(paradise, "Sweet Lassi", "Beverages", "99.00",
                "Chilled creamy yogurt drink sweetened with sugar and cardamom.", img("1572490122747-3968b75cc699"));

        // Bella Napoli menu
        createFood(bellaNapoli, "Margherita Pizza", "Pizza", "329.00",
                "San Marzano tomato sauce, fresh mozzarella and basil on a wood-fired crust.", img("1513104890138-7c749659a591"));
        createFood(bellaNapoli, "Farmhouse Pizza", "Pizza", "449.00",
                "Loaded with bell peppers, onions, mushrooms, sweet corn and mozzarella.", img("1565299624946-b28f40a0ae38"));
        createFood(bellaNapoli, "Spicy Chicken Tikka Pizza", "Pizza", "499.00",
                "Tandoori chicken tikka, red onions, capsicum and a spicy mint drizzle.", img("1574071318508-1cdbab80d002"));
        createFood(bellaNapoli, "Garlic Breadsticks", "Snacks", "169.00",
                "Baked to order and brushed with garlic-herb butter. Served with dip.", img("1509440159596-0249088772ff"));
        createFood(bellaNapoli, "Penne Alfredo Pasta", "Main Course", "349.00",
                "Penne tossed in a rich parmesan cream sauce with herbs.", img("1621996346565-e3dbc646d9a9"));
        createFood(bellaNapoli, "Tiramisu", "Desserts", "249.00",
                "Coffee-soaked ladyfingers layered with mascarpone cream and cocoa.", img("1571877227200-a0d98ea607e9"));
        createFood(bellaNapoli, "Cold Coffee", "Beverages", "149.00",
                "Double-shot espresso blended smooth with milk and topped with cream.", img("1461023058943-07fcbe16d735"));

        // Smash & Grill menu
        createFood(smashGrill, "Classic Cheeseburger", "Burgers", "229.00",
                "Smashed beef-style patty with cheddar, pickles, onions and house sauce.", img("1568901346375-23c9450c58cd"));
        createFood(smashGrill, "Crunchy Chicken Burger", "Burgers", "269.00",
                "Buttermilk-fried chicken fillet, lettuce and creamy mayo in a toasted bun.", img("1571091718767-18b5b1457add"));
        createFood(smashGrill, "Double Patty Smash Burger", "Burgers", "349.00",
                "Two smashed patties, double cheese, caramelised onions and burger sauce.", img("1550547660-d9450f859349"));
        createFood(smashGrill, "Peri Peri Fries", "Snacks", "159.00",
                "Golden crispy fries tossed in fiery peri peri seasoning.", img("1573089643056-fbcd58c19403"));
        createFood(smashGrill, "Loaded Nachos", "Snacks", "219.00",
                "Crunchy tortilla chips topped with cheese sauce, salsa and jalapenos.", img("1513456852971-30c0b8199d4d"));
        createFood(smashGrill, "Oreo Thick Shake", "Beverages", "199.00",
                "Blended vanilla ice cream, Oreo cookies and milk topped with whipped cream.", img("1541658016709-82535e94bc69"));
        createFood(smashGrill, "Choco Lava Cake", "Desserts", "149.00",
                "Warm chocolate cake with a molten centre, served fresh from the oven.", img("1624353365286-3f8d62daad51"));

        // Madras Tiffin menu (pending approval - hidden from customers until approved)
        createFood(madrasTiffin, "Masala Dosa", "South Indian", "189.00",
                "Crispy golden dosa filled with spiced potato masala. Served with chutney and sambar.", img("1630383249896-424e482df921"));
        createFood(madrasTiffin, "Idli Sambar", "South Indian", "129.00",
                "Soft steamed rice cakes with piping hot sambar and coconut chutney.", img("1589301760014-d929f3979dbc"));
        createFood(madrasTiffin, "Medu Vada", "Snacks", "99.00",
                "Crisp savoury lentil doughnuts served with chutney.", img("1601050690597-df0568f70950"));
        createFood(madrasTiffin, "Filter Coffee", "Beverages", "79.00",
                "Authentic South Indian filter coffee brewed strong with frothy milk.", img("1509042239860-f550ce710b93"));
        createFood(madrasTiffin, "Curd Rice", "Main Course", "159.00",
                "Comforting tempered yogurt rice with pomegranate and curry leaves.", img("1546069901-ba9599a7e63c"));
        createFood(madrasTiffin, "Ven Pongal", "South Indian", "149.00",
                "Rice and moong dal cooked with ghee, black pepper, cumin and cashews.", img("1631452180519-c014fe946bc7"));

        // Demo customer addresses
        Address home = new Address();
        home.setUser(customer);
        home.setLabel("Home");
        home.setAddressLine("Flat 302, Green Residency, Madhapur");
        home.setCity("Hyderabad");
        home.setPincode("500081");
        home.setPhone("9876543210");
        home.setDefaultAddress(true);
        addressRepository.save(home);

        Address work = new Address();
        work.setUser(customer);
        work.setLabel("Work");
        work.setAddressLine("Plot 14, Cyber Towers, Hitec City");
        work.setCity("Hyderabad");
        work.setPincode("500081");
        work.setPhone("9876543210");
        work.setDefaultAddress(false);
        addressRepository.save(work);

        log.info("Demo seed complete. Admin: {}", admin.getEmail());
    }

    private User createUser(String name, String email, String rawPassword, String phone, Role role) {
        User user = new User();
        user.setName(name);
        user.setEmail(email.toLowerCase());
        user.setPassword(passwordEncoder.encode(rawPassword));
        user.setPhone(phone);
        user.setRole(role);
        user.setActive(true);
        return userRepository.save(user);
    }

    private Restaurant createRestaurant(User owner, String name, String categoryName, String description,
                                        String cuisine, String imageUrl, String address, String city,
                                        String phone, String deliveryFee, int deliveryTimeMinutes,
                                        String rating, RestaurantStatus status) {
        Restaurant restaurant = new Restaurant();
        restaurant.setOwner(owner);
        restaurant.setName(name);
        restaurant.setCategory(restaurantCategories.get(categoryName));
        restaurant.setDescription(description);
        restaurant.setCuisine(cuisine);
        restaurant.setImageUrl(imageUrl);
        restaurant.setAddress(address);
        restaurant.setCity(city);
        restaurant.setPhone(phone);
        restaurant.setDeliveryFee(new BigDecimal(deliveryFee));
        restaurant.setDeliveryTimeMinutes(deliveryTimeMinutes);
        restaurant.setAvgRating(new BigDecimal(rating));
        restaurant.setStatus(status);
        return restaurantRepository.save(restaurant);
    }

    private void createFood(Restaurant restaurant, String name, String categoryName, String price,
                            String description, String imageUrl) {
        FoodItem item = new FoodItem();
        item.setRestaurant(restaurant);
        item.setName(name);
        item.setCategory(foodCategories.get(categoryName));
        item.setPrice(new BigDecimal(price));
        item.setDescription(description);
        item.setImageUrl(imageUrl);
        item.setAvailable(true);
        foodItemRepository.save(item);
    }

    private String img(String photoId) {
        return "https://images.unsplash.com/photo-" + photoId + "?auto=format&fit=crop&w=800&q=80";
    }
}
