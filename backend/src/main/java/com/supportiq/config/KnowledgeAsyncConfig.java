package com.supportiq.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;
import org.springframework.beans.factory.annotation.Value;

import java.util.concurrent.Executor;

@Configuration
@EnableAsync
public class KnowledgeAsyncConfig {
    @Value("${app.ai.processing.core-pool-size:2}") private int corePoolSize;
    @Value("${app.ai.processing.max-pool-size:4}") private int maxPoolSize;
    @Value("${app.ai.processing.queue-capacity:40}") private int queueCapacity;

    @Bean(name="knowledgeTaskExecutor")
    public Executor knowledgeTaskExecutor() {
        ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
        int core = Math.max(1, corePoolSize);
        executor.setCorePoolSize(core);
        executor.setMaxPoolSize(Math.max(core, maxPoolSize));
        executor.setQueueCapacity(Math.max(1, queueCapacity));
        executor.setThreadNamePrefix("knowledge-processor-"); executor.setWaitForTasksToCompleteOnShutdown(true);
        executor.setAwaitTerminationSeconds(20); executor.initialize();
        return executor;
    }
}
