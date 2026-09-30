package com.spring.cloudgateway.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.security.config.annotation.web.reactive.EnableWebFluxSecurity;
import org.springframework.security.config.web.server.ServerHttpSecurity;
import org.springframework.security.web.server.SecurityWebFilterChain;

/**
 * DEV ONLY. Loaded solely when the gateway is started with spring.profiles.active=dev.
 * Permits every request so local curl checks can reach userms and credit through the gateway.
 * Do not use this profile outside local development.
 */
@Configuration
@Profile("dev")
@EnableWebFluxSecurity
public class DevGatewaySecurityConfig {

    @Bean
    public SecurityWebFilterChain devSpringSecurityFilterChain(ServerHttpSecurity http) {
        http
            .csrf(ServerHttpSecurity.CsrfSpec::disable)
            .authorizeExchange(exchanges -> exchanges.anyExchange().permitAll());
        return http.build();
    }
}
