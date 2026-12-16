package com.ms.credit.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.ms.credit.dto.CreditScoreDTO;
import com.ms.credit.service.CreditScoreService;

@ExtendWith(MockitoExtension.class)
class CreditScoreControllerTest {

    private MockMvc mockMvc;

    @Mock
    private CreditScoreService creditScoreService;

    @InjectMocks
    private CreditScoreController creditScoreController;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(creditScoreController).build();
    }

    @Test
    void getCreditScoreReturnsScoreDto() throws Exception {
        when(creditScoreService.getCreditScoreByUserId(1))
                .thenReturn(new CreditScoreDTO(1, 745L, "2026-09-30"));

        mockMvc.perform(get("/score/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.userId").value(1))
                .andExpect(jsonPath("$.score").value(745));
    }

    @Test
    void calculateCreditScorePostsPayload() throws Exception {
        when(creditScoreService.calculateCreditScore(any(CreditScoreDTO.class)))
                .thenReturn(new CreditScoreDTO(1, 710L, "2026-09-30"));

        mockMvc.perform(post("/score/calculate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"userId\":1,\"score\":710,\"date\":\"2026-09-30\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.score").value(710));
    }

    @Test
    void getAverageCreditScoreReturnsDouble() throws Exception {
        when(creditScoreService.getAverageCreditScore()).thenReturn(725.5);

        mockMvc.perform(get("/score/average"))
                .andExpect(status().isOk())
                .andExpect(content().string("725.5"));
    }

    @Test
    void deleteCreditScoreDelegatesToService() throws Exception {
        mockMvc.perform(delete("/score/1"))
                .andExpect(status().isOk());

        verify(creditScoreService).deleteCreditScoreByUserId(1);
    }

    @Test
    void calculateBatchCreditScoresReturnsSavedList() throws Exception {
        when(creditScoreService.calculateBatchCreditScores(any()))
                .thenReturn(List.of(new CreditScoreDTO(1, 700L, "2026-09-30")));

        mockMvc.perform(post("/score/batch")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("[{\"userId\":1,\"score\":700,\"date\":\"2026-09-30\"}]"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].score").value(700));
    }
}
