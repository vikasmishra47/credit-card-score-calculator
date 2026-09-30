package com.spring.cloudgateway.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Profile;
import org.springframework.security.config.annotation.web.reactive.EnableWebFluxSecurity;
import org.springframework.security.config.web.server.ServerHttpSecurity;
import org.springframework.security.web.server.SecurityWebFilterChain;

/**
 * Gateway security for any profile other than dev.
 * oauth2Login is not called: this module has no OAuth client registration, and enabling it
 * stops startup on placeholder credentials. Protected routes then have no login mechanism
 * and respond 401. Use the dev profile for local curl checks, or add a real OAuth client later.
 */
@EnableWebFluxSecurity
@Profile("!dev")
public class GatewaySecurityConfig {

    @Bean
    public SecurityWebFilterChain springSecurityFilterChain(ServerHttpSecurity http) {
        http
            .csrf(ServerHttpSecurity.CsrfSpec::disable)
            .authorizeExchange(exchanges -> exchanges
                .pathMatchers("/users/login", "/users/register").permitAll()
                .pathMatchers("/users/**", "/score/**").authenticated()
                .anyExchange().permitAll());
        return http.build();
    }
}
