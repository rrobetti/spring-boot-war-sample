package com.example.taskmanager.config;

import com.example.taskmanager.dto.TaskRequest;
import com.example.taskmanager.entity.TaskPriority;
import com.example.taskmanager.entity.TaskStatus;
import com.example.taskmanager.repository.TaskRepository;
import com.example.taskmanager.service.TaskService;
import java.time.LocalDate;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class TaskDataInitializer implements ApplicationRunner {
    private final TaskRepository repository;
    private final TaskService service;

    public TaskDataInitializer(TaskRepository repository, TaskService service) {
        this.repository = repository;
        this.service = service;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (repository.count() != 0) {
            return;
        }
        String[] titles = {
                "Plan the next sprint", "Review accessibility checklist", "Write release notes",
                "Refresh project documentation", "Prepare design review", "Investigate slow dashboard",
                "Organize customer feedback", "Update onboarding guide", "Run regression checks",
                "Prototype notification settings", "Schedule team retrospective", "Archive completed research",
                "Draft API integration examples", "Audit keyboard navigation", "Celebrate the milestone"
        };
        String[] descriptions = {
                "<p>Choose the next <strong>three priorities</strong> with the team.</p>",
                "<ul><li>Keyboard controls</li><li>Screen reader labels</li><li>Color contrast</li></ul>",
                "<p>Summarize improvements and include <em>upgrade notes</em>.</p>",
                "<h3>Documentation</h3><p>Check setup instructions and examples.</p>",
                "<p>Collect sketches and review open questions.</p>",
                "<p>Measure rendering and database response times.</p>",
                "<blockquote>Make everyday work easier.</blockquote><p>Group feedback by theme.</p>",
                "<ol><li>Welcome</li><li>Local setup</li><li>First contribution</li></ol>",
                "<p>Cover happy paths and validation errors.</p>",
                "<p>Explore quiet hours and email preferences.</p>",
                "<p>Discuss what went well and one thing to improve.</p>",
                "<p>Move approved findings into the knowledge base.</p>",
                "<p>Include a <code>POST /api/tasks</code> example.</p>",
                "<p>Test focus order and visible focus indicators.</p>",
                "<p>Thank everyone for their <strong>excellent work</strong>!</p>"
        };
        for (int i = 0; i < titles.length; i++) {
            LocalDate dueDate = i == 3 || i == 10 ? null : LocalDate.now().plusDays(i - 5);
            service.create(new TaskRequest(titles[i], descriptions[i], TaskStatus.values()[i % 3],
                    TaskPriority.values()[(i / 3) % 3], dueDate));
        }
    }
}
