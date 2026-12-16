package com.credit.userms.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import com.credit.userms.dto.UserDTO;
import com.credit.userms.entity.User;
import com.credit.userms.repository.UserRepository;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private BCryptPasswordEncoder passwordEncoder;

    @InjectMocks
    private UserService userService;

    @Test
    void registerUserEncodesPasswordAndSaves() {
        User input = new User();
        input.setUsername("vikas");
        input.setPassword("secret");
        input.setEmail("vikas@example.com");
        input.setRole("USER");

        when(passwordEncoder.encode("secret")).thenReturn("hashed-secret");
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        UserDTO dto = userService.registerUser(input);

        assertNotNull(dto);
        assertEquals("vikas", dto.getUsername());
        assertEquals("vikas@example.com", dto.getEmail());
        assertEquals("hashed-secret", input.getPassword());
        verify(userRepository).save(input);
    }

    @Test
    void loginUserReturnsDtoWhenPasswordMatches() {
        User stored = new User();
        stored.setUsername("vikas");
        stored.setPassword("hashed");
        stored.setEmail("vikas@example.com");
        stored.setRole("USER");

        when(userRepository.findByUsername("vikas")).thenReturn(stored);
        when(passwordEncoder.matches("secret", "hashed")).thenReturn(true);

        UserDTO dto = userService.loginUser("vikas", "secret");

        assertNotNull(dto);
        assertEquals("vikas", dto.getUsername());
    }

    @Test
    void loginUserReturnsNullWhenPasswordWrong() {
        User stored = new User();
        stored.setUsername("vikas");
        stored.setPassword("hashed");

        when(userRepository.findByUsername("vikas")).thenReturn(stored);
        when(passwordEncoder.matches("wrong", "hashed")).thenReturn(false);

        assertNull(userService.loginUser("vikas", "wrong"));
    }

    @Test
    void getUserDetailsReturnsDtoOrNull() {
        User stored = new User();
        stored.setUsername("vikas");
        stored.setEmail("vikas@example.com");
        stored.setRole("USER");

        when(userRepository.findById(1L)).thenReturn(Optional.of(stored));
        when(userRepository.findById(99L)).thenReturn(Optional.empty());

        assertEquals("vikas@example.com", userService.getUserDetails(1L).getEmail());
        assertNull(userService.getUserDetails(99L));
    }
}
