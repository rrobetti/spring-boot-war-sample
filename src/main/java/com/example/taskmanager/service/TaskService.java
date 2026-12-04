package com.example.taskmanager.service;

import com.example.taskmanager.dto.TaskRequest;
import com.example.taskmanager.dto.TaskResponse;
import com.example.taskmanager.entity.Task;
import com.example.taskmanager.entity.TaskStatus;
import com.example.taskmanager.exception.TaskNotFoundException;
import com.example.taskmanager.repository.TaskRepository;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class TaskService {
    private final TaskRepository repository;
    private final HtmlSanitizer sanitizer;

    public TaskService(TaskRepository repository, HtmlSanitizer sanitizer) {
        this.repository = repository;
        this.sanitizer = sanitizer;
    }

    public List<TaskResponse> list() {
        return repository.findAll(Sort.by(Sort.Direction.DESC, "createdAt", "id"))
                .stream().map(TaskResponse::from).toList();
    }

    public TaskResponse get(long id) {
        return TaskResponse.from(find(id));
    }

    @Transactional
    public TaskResponse create(TaskRequest request) {
        Task task = new Task();
        apply(task, request);
        return TaskResponse.from(repository.saveAndFlush(task));
    }

    @Transactional
    public TaskResponse update(long id, TaskRequest request) {
        Task task = find(id);
        apply(task, request);
        return TaskResponse.from(repository.saveAndFlush(task));
    }

    @Transactional
    public void delete(long id) {
        repository.delete(find(id));
    }

    public Map<String, Long> statistics() {
        List<Task> tasks = repository.findAll();
        Map<String, Long> counts = new LinkedHashMap<>();
        counts.put("total", (long) tasks.size());
        for (TaskStatus status : TaskStatus.values()) {
            counts.put(status.name(), tasks.stream().filter(task -> task.getStatus() == status).count());
        }
        return counts;
    }

    private Task find(long id) {
        return repository.findById(id).orElseThrow(() -> new TaskNotFoundException(id));
    }

    private void apply(Task task, TaskRequest request) {
        task.setTitle(request.title().strip());
        task.setDescription(sanitizer.sanitize(request.description()));
        task.setStatus(request.status());
        task.setPriority(request.priority());
        task.setDueDate(request.dueDate());
    }
}
