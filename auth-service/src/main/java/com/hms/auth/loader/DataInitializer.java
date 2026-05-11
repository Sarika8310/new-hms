package com.hms.auth.loader;

import com.hms.auth.entity.User;
import com.hms.auth.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class DataInitializer implements CommandLineRunner {

    @Autowired
    private UserRepository userRepository;

    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

    @Override
    public void run(String... args) throws Exception {
        // Clear and reseeding for consistency in demo
        System.out.println(">>> SEEDING: Initializing demo users...");
        
        seedUser("admin",      "password", "ADMIN",   "7406752169");
        seedUser("dr_smith",   "password", "DOCTOR",  "7406752169");
        seedUser("dr_sarah",   "password", "DOCTOR",  "7406752169");
        seedUser("jane_doe",   "password", "PATIENT", "7406752169");
        seedUser("john_smith", "password", "PATIENT", "7406752169");
        
        System.out.println(">>> SEEDED: All Demo Users ready with 'password'.");
    }

    private void seedUser(String username, String password, String role, String phone) {
        userRepository.findByUsername(username).ifPresentOrElse(
            user -> {
                user.setPassword(encoder.encode(password));
                user.setRole(role);
                user.setPhone(phone);
                user.setIsVerified(true);
                userRepository.save(user);
            },
            () -> {
                User user = new User();
                user.setUsername(username);
                user.setPassword(encoder.encode(password));
                user.setRole(role);
                user.setPhone(phone);
                user.setIsVerified(true);
                userRepository.save(user);
            }
        );
    }
}
