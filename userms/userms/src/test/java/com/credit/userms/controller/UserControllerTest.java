package com.credit.userms.controller;

import static org.hamcrest.Matchers.startsWith;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.credit.userms.dto.UserDTO;
import com.credit.userms.entity.User;
import com.credit.userms.service.UserService;

@ExtendWith(MockitoExtension.class)
class UserControllerTest {

    private MockMvc mockMvc;

    @Mock
    private UserService userService;

    @InjectMocks
    private UserController userController;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(userController, "jwtSecret", "test-only-jwt-secret-key-at-least-32-chars");
        mockMvc = MockMvcBuilders.standaloneSetup(userController).build();
    }

    @Test
    void registerUserReturnsUserDto() throws Exception {
        when(userService.registerUser(any(User.class)))
                .thenReturn(new UserDTO("vikas", "vikas@example.com", "USER"));

        mockMvc.perform(post("/users/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"vikas\",\"password\":\"secret\",\"email\":\"vikas@example.com\",\"role\":\"USER\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("vikas"))
                .andExpect(jsonPath("$.email").value("vikas@example.com"));
    }

    @Test
    void loginUserIssuesBearerJwtOnValidCredentials() throws Exception {
        when(userService.loginUser("vikas", "secret"))
                .thenReturn(new UserDTO("vikas", "vikas@example.com", "USER"));

        mockMvc.perform(post("/users/login")
                        .param("username", "vikas")
                        .param("password", "secret"))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.AUTHORIZATION, startsWith("Bearer ")))
                .andExpect(jsonPath("$.username").value("vikas"));
    }

    @Test
    void loginUserReturns401OnInvalidCredentials() throws Exception {
        when(userService.loginUser("vikas", "wrong")).thenReturn(null);

        mockMvc.perform(post("/users/login")
                        .param("username", "vikas")
                        .param("password", "wrong"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void getUserByIdReturnsEmailOr404() throws Exception {
        when(userService.getUserDetails(1L))
                .thenReturn(new UserDTO("vikas", "vikas@example.com", "USER"));
        when(userService.getUserDetails(99L)).thenReturn(null);

        mockMvc.perform(get("/users/1"))
                .andExpect(status().isOk())
                .andExpect(content().string("vikas@example.com"));

        mockMvc.perform(get("/users/99"))
                .andExpect(status().isNotFound());
    }
}
