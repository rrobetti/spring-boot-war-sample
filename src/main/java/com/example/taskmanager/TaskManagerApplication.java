package com.example.taskmanager;

import com.example.taskmanager.config.DatabaseEnvironmentInitializer;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.boot.web.servlet.support.SpringBootServletInitializer;

@SpringBootApplication
public class TaskManagerApplication extends SpringBootServletInitializer {
    public static void main(String[] args) {
        createApplication().run(args);
    }

    public static SpringApplication createApplication() {
        SpringApplication application = new SpringApplication(TaskManagerApplication.class);
        application.addInitializers(new DatabaseEnvironmentInitializer());
        return application;
    }

    @Override
    protected SpringApplicationBuilder configure(SpringApplicationBuilder builder) {
        return builder.sources(TaskManagerApplication.class)
                .initializers(new DatabaseEnvironmentInitializer());
    }
}
