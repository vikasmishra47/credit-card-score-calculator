package com.ms.credit.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import org.springframework.kafka.core.KafkaTemplate;

import com.ms.credit.client.UserManagementClient;
import com.ms.credit.dto.CreditScoreDTO;
import com.ms.credit.dto.NotificationDTO;
import com.ms.credit.dto.ScoreHistoryDTO;
import com.ms.credit.entity.CreditScore;
import com.ms.credit.repository.CreditScoreRepository;

import reactor.core.publisher.Mono;

@ExtendWith(MockitoExtension.class)
public class CreditScoreServiceTest {

    @InjectMocks
    private CreditScoreService creditScoreService;

    @Mock
    private CreditScoreRepository creditScoreRepository;

    @Mock
    private KafkaTemplate<String, NotificationDTO> kafkaTemplate;

    @Mock
    private RedisTemplate<String, Object> redisTemplate;

    @Mock
    private ValueOperations<String, Object> valueOperations;

    @Mock
    private UserManagementClient userManagementClient;

    @BeforeEach
    void setUp() {
        lenient().when(redisTemplate.opsForValue()).thenReturn(valueOperations);
    }

    @Test
    public void testGetCreditScoreByEmailId() {
        String emailId = "test@example.com";
        CreditScore creditScore = new CreditScore(1, 750L, "2026-09-30");
        when(userManagementClient.getUserDetails(1)).thenReturn(Mono.just(emailId));
        when(valueOperations.get(emailId)).thenReturn(creditScore);

        CreditScoreDTO result = creditScoreService.getCreditScoreByEmailId(1);

        assertNotNull(result);
        assertEquals(750L, result.getScore());
        verify(kafkaTemplate).send(eq("credit-score-updates"), any(NotificationDTO.class));
    }

    @Test
    public void testGetCreditScoreByUserId() {
        CreditScore creditScore = new CreditScore(1, 720L, "2026-09-30");
        when(creditScoreRepository.findTopByUserIdOrderByDateDesc(1)).thenReturn(creditScore);

        CreditScoreDTO result = creditScoreService.getCreditScoreByUserId(1);

        assertNotNull(result);
        assertEquals(720L, result.getScore());
        assertEquals(1, result.getUserId());
    }

    @Test
    public void testCalculateCreditScore() {
        CreditScoreDTO creditScoreDTO = new CreditScoreDTO(1, 700L, "2026-09-30");
        CreditScore saved = new CreditScore(1, 700L, "2026-09-30");
        when(userManagementClient.getUserDetails(1)).thenReturn(Mono.just("test@example.com"));
        when(creditScoreRepository.save(any(CreditScore.class))).thenReturn(saved);

        CreditScoreDTO result = creditScoreService.calculateCreditScore(creditScoreDTO);

        assertNotNull(result);
        assertEquals(700L, result.getScore());
        verify(valueOperations).set(eq("test@example.com"), any(CreditScore.class));
    }

    @Test
    public void testUpdateCreditScore() {
        CreditScore existing = new CreditScore(1, 680L, "2026-09-01");
        CreditScoreDTO updateDto = new CreditScoreDTO(1, 740L, "2026-09-30");
        when(creditScoreRepository.findTopByUserIdOrderByDateDesc(1)).thenReturn(existing);
        when(creditScoreRepository.save(any(CreditScore.class))).thenAnswer(inv -> inv.getArgument(0));

        CreditScoreDTO result = creditScoreService.updateCreditScore(1, updateDto);

        assertEquals(740L, result.getScore());
        assertEquals("2026-09-30", result.getDate());
    }

    @Test
    public void testUpdateCreditScoreThrowsWhenMissing() {
        when(creditScoreRepository.findTopByUserIdOrderByDateDesc(99)).thenReturn(null);

        assertThrows(IllegalArgumentException.class,
                () -> creditScoreService.updateCreditScore(99, new CreditScoreDTO(99, 700L, "2026-09-30")));
    }

    @Test
    public void testDeleteCreditScoreByUserId() {
        creditScoreService.deleteCreditScoreByUserId(1);

        verify(creditScoreRepository).deleteByUserId(1);
    }

    @Test
    public void testGetCreditScoreHistoryByUserId() {
        CreditScore entry = new CreditScore(1, 710L, "2026-09-30");
        when(creditScoreRepository.findByUserId(anyInt())).thenReturn(List.of(entry));

        List<ScoreHistoryDTO> result = creditScoreService.getCreditScoreHistoryByUserId(1);

        assertFalse(result.isEmpty());
        assertEquals(1, result.get(0).getUserId());
    }

    @Test
    public void testGetAverageCreditScore() {
        when(creditScoreRepository.findAll()).thenReturn(List.of(
                new CreditScore(1, 700L, "2026-09-29"),
                new CreditScore(2, 800L, "2026-09-30")));

        double avgScore = creditScoreService.getAverageCreditScore();

        assertEquals(750.0, avgScore);
    }

    @Test
    public void testRefreshCreditScoresIncrementsScores() {
        CreditScore s1 = new CreditScore(1, 700L, "2026-09-29");
        CreditScore s2 = new CreditScore(2, 750L, "2026-09-30");
        when(creditScoreRepository.findAll()).thenReturn(List.of(s1, s2));

        creditScoreService.refreshCreditScores();

        assertEquals(701L, s1.getScore());
        assertEquals(751L, s2.getScore());
        verify(creditScoreRepository).saveAll(any());
    }
}
