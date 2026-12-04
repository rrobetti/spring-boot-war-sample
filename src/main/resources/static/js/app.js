(function ($) {
  'use strict';

  $(function () {
    var statusNames = { TODO: 'To do', IN_PROGRESS: 'In progress', DONE: 'Done' };
    var priorityNames = { HIGH: 'High', MEDIUM: 'Medium', LOW: 'Low' };
    var tasks = [];
    var editingId = null;
    var deletingTask = null;
    var returnFocus = null;
    var saving = false;
    var deleting = false;
    var loading = false;
    var reloadRequested = false;
    var csrf = null;
    var chartCounts = { TODO: 0, IN_PROGRESS: 0, DONE: 0 };
    var page = 0;
    var pageSize = 10;
    var sortKey = 'dueDate';
    var sortAscending = true;

    if (!window.bootstrap) {
      notify('Some local application assets could not be loaded. Please reload the page or contact your administrator.', 'danger');
      $('#new-task-button, #refresh-button, #logout-button').prop('disabled', true);
      return;
    }

    var taskModalElement = document.getElementById('task-modal');
    var deleteModalElement = document.getElementById('delete-modal');
    var taskModal = new bootstrap.Modal(taskModalElement);
    var deleteModal = new bootstrap.Modal(deleteModalElement);

    function escapeHtml(value) {
      return $('<span>').text(value == null ? '' : String(value)).html();
    }

    function plainDescription(value) {
      var fragment = document.createElement('template');
      fragment.innerHTML = String(value || '');
      fragment.content.querySelectorAll('script,style,iframe,object').forEach(function (node) { node.remove(); });
      fragment.content.querySelectorAll('br').forEach(function (node) { node.replaceWith(document.createTextNode('\n')); });
      fragment.content.querySelectorAll('p,li,blockquote,div,h2,h3,h4').forEach(function (node) {
        node.before(document.createTextNode('\n'));
        node.after(document.createTextNode('\n'));
      });
      return (fragment.content.textContent || '').replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    }

    function notify(message, type) {
      var alert = $('<div>', { class: 'alert alert-' + (type || 'success') + ' alert-dismissible fade show', role: type === 'danger' ? 'alert' : 'status' });
      alert.append($('<span>').text(message));
      alert.append($('<button>', { type: 'button', class: 'btn-close', 'data-bs-dismiss': 'alert', 'aria-label': 'Dismiss notification' }));
      if (type === 'danger' && message.indexOf('session') !== -1) {
        alert.append(' ', $('<a>', { href: 'login', class: 'alert-link', text: 'Sign in again' }));
      }
      $('#notifications').append(alert);
      if (type !== 'danger') {
        window.setTimeout(function () { if (alert[0].isConnected) bootstrap.Alert.getOrCreateInstance(alert[0]).close(); }, 6000);
      }
    }

    function errorMessage(xhr, fallback) {
      if (xhr && xhr.status === 401) return 'Your session has expired. Sign in again to continue.';
      if (xhr && xhr.status === 403) return 'Your request could not be authorized. Refresh the page and try again.';
      if (xhr && xhr.status === 404) return 'This task no longer exists. Refresh the list and try again.';
      if (xhr && xhr.status === 0) return 'Cannot connect to the server. Check your connection and try again.';
      if (xhr && xhr.status === 400) {
        var body = xhr.responseJSON;
        if (body && typeof body.message === 'string') return body.message;
        return 'Please check the task fields and try again.';
      }
      return fallback;
    }

    async function mutate(url, method, data, retried) {
      if (!csrf) {
        csrf = await $.ajax({ url: 'api/csrf', dataType: 'json', cache: false });
      }
      if (!csrf || !csrf.headerName || !csrf.token) throw new Error('Missing CSRF token');
      var headers = {};
      headers[csrf.headerName] = csrf.token;
      try {
        return await $.ajax({
          url: url,
          method: method,
          headers: headers,
          contentType: data === undefined ? undefined : 'application/json',
          data: data === undefined ? undefined : JSON.stringify(data)
        });
      } catch (xhr) {
        if (xhr.status === 403 && !retried) {
          csrf = null;
          return mutate(url, method, data, true);
        }
        throw xhr;
      }
    }

    function statusLabel(value) {
      var key = Object.prototype.hasOwnProperty.call(statusNames, value) ? value : 'TODO';
      var badgeClass = { TODO: 'text-bg-secondary', IN_PROGRESS: 'text-bg-primary', DONE: 'text-bg-success' }[key];
      return $('<span>', { class: 'badge task-status ' + badgeClass }).text(statusNames[value] || 'Unknown');
    }

    function validDueDate(value) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
      var date = new Date(value + 'T00:00:00Z');
      return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
    }

    function formattedDate(value) {
      if (!validDueDate(value)) return value || '';
      return new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(value + 'T00:00:00Z'));
    }

    function currentDate() {
      var date = new Date();
      return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
    }

    function filteredTasks() {
      var query = String($('#task-search').val() || '').trim().toLocaleLowerCase();
      var status = $('#status-filter').val();
      var priority = $('#priority-filter').val();
      var priorityOrder = { HIGH: 0, MEDIUM: 1, LOW: 2 };
      return tasks.filter(function (task) {
        var text = (String(task.title || '') + ' ' + plainDescription(task.description).replace(/\s+/g, ' ')).toLocaleLowerCase();
        return (!query || text.indexOf(query) !== -1) &&
          (!status || task.status === status) &&
          (!priority || task.priority === priority);
      }).sort(function (left, right) {
        var a = left[sortKey] || '';
        var b = right[sortKey] || '';
        if (sortKey === 'priority') {
          a = priorityOrder[left.priority] == null ? 3 : priorityOrder[left.priority];
          b = priorityOrder[right.priority] == null ? 3 : priorityOrder[right.priority];
        } else {
          a = String(a).toLocaleLowerCase();
          b = String(b).toLocaleLowerCase();
        }
        if (sortKey === 'dueDate' && (!a || !b)) return !a ? (!b ? 0 : 1) : -1;
        var comparison = a < b ? -1 : a > b ? 1 : 0;
        return sortAscending ? comparison : -comparison;
      });
    }

    function renderTasks() {
      var visibleTasks = filteredTasks();
      var pageCount = Math.ceil(visibleTasks.length / pageSize);
      page = Math.min(page, Math.max(0, pageCount - 1));
      var start = page * pageSize;
      var shownTasks = visibleTasks.slice(start, start + pageSize);
      var body = $('#tasks-table tbody').empty();
      if (!shownTasks.length) {
        $('<tr>').append($('<td>', { colspan: 5, class: 'text-center text-secondary py-4' })
          .text(tasks.length ? 'No tasks match your search or filters.' : 'No tasks yet. Select “New task” to get started.')).appendTo(body);
      }
      shownTasks.forEach(function (task) {
        var row = $('<tr>').attr('data-task-id', task.id);
        var title = $('<td>').append($('<div>', { class: 'task-title' }).text(task.title || ''));
        var description = plainDescription(task.description).replace(/\s+/g, ' ').trim();
        if (description) title.append($('<div>', { class: 'task-description' }).text(description.length > 130 ? description.slice(0, 130) + '\u2026' : description));
        row.append(title);
        row.append($('<td>').append(statusLabel(task.status)));
        var priority = Object.prototype.hasOwnProperty.call(priorityNames, task.priority) ? task.priority : 'MEDIUM';
        row.append($('<td>').append($('<span>', { class: 'priority priority-' + priority.toLowerCase() }).text(priorityNames[priority])));
        var dueDate = $('<td>');
        if (task.dueDate && validDueDate(task.dueDate)) {
          var dueTime = $('<time>', { datetime: task.dueDate }).text(formattedDate(task.dueDate));
          if (task.status !== 'DONE' && task.dueDate < currentDate()) dueTime.addClass('due-overdue').append($('<span>', { class: 'visually-hidden' }).text(' (overdue)'));
          dueDate.append(dueTime);
        } else {
          dueDate.append($('<span>', { class: 'text-secondary' }).text(task.dueDate || 'No due date'));
        }
        row.append(dueDate);
        var actions = $('<td>');
        actions.append($('<button>', { type: 'button', class: 'btn btn-outline-secondary row-action me-2', 'data-action': 'edit' }).append('Edit', $('<span>', { class: 'visually-hidden' }).text(' task')));
        actions.append($('<button>', { type: 'button', class: 'btn btn-outline-danger row-action', 'data-action': 'delete' }).append('Delete', $('<span>', { class: 'visually-hidden' }).text(' task')));
        row.append(actions).appendTo(body);
      });
      var first = visibleTasks.length ? start + 1 : 0;
      var last = Math.min(start + pageSize, visibleTasks.length);
      $('#table-page-info').text('Showing ' + first + '–' + last + ' of ' + visibleTasks.length + ' tasks');
      $('#previous-page').prop('disabled', page === 0);
      $('#next-page').prop('disabled', page >= pageCount - 1);
      $('#table-status').text(visibleTasks.length + ' tasks match the current filters.');
    }

    $('#task-search').on('input', function () { page = 0; renderTasks(); });
    $('#status-filter, #priority-filter').on('change', function () { page = 0; renderTasks(); });
    $('#previous-page').on('click', function () { if (page > 0) { page--; renderTasks(); } });
    $('#next-page').on('click', function () {
      if ((page + 1) * pageSize < filteredTasks().length) { page++; renderTasks(); }
    });
    $('.table-sort').on('click', function () {
      var nextKey = $(this).data('sort');
      sortAscending = nextKey === sortKey ? !sortAscending : true;
      sortKey = nextKey;
      page = 0;
      $('.table-sort').closest('th').removeAttr('aria-sort');
      $(this).closest('th').attr('aria-sort', sortAscending ? 'ascending' : 'descending');
      renderTasks();
    });

    function updateOverview(counts, fromTasks) {
      var total = 0;
      Object.keys(chartCounts).forEach(function (key) {
        var count = Number(counts[key]);
        chartCounts[key] = Number.isFinite(count) && count >= 0 ? count : 0;
        total += chartCounts[key];
      });
      $('#stat-total').text(total);
      $('#stat-todo').text(chartCounts.TODO);
      $('#stat-progress').text(chartCounts.IN_PROGRESS);
      $('#stat-done').text(chartCounts.DONE);
      $('#overview-note').text(fromTasks ? 'Overview calculated from the loaded task list.' : total ? chartCounts.DONE + ' of ' + total + ' tasks complete. Keep it going!' : 'Your next chapter starts with a new task.');
      drawChart();
    }

    function drawChart() {
      var container = document.getElementById('status-chart');
      var keys = Object.keys(chartCounts);
      var total = keys.reduce(function (sum, key) { return sum + chartCounts[key]; }, 0);
      var progress = $('<div>', { class: 'progress mb-4', role: 'img', 'aria-label': keys.map(function (key) { return statusNames[key] + ': ' + chartCounts[key]; }).join(', ') });
      var legend = $('<div>', { class: 'chart-legend' });
      keys.forEach(function (key) {
        var count = chartCounts[key];
        var percentage = total ? count / total * 100 : 0;
        if (percentage) {
          progress.append($('<div>', {
            class: 'progress-bar chart-' + key.toLowerCase(),
            role: 'progressbar',
            style: 'width: ' + percentage + '%',
            'aria-valuenow': Math.round(percentage),
            'aria-valuemin': 0,
            'aria-valuemax': 100,
            'aria-label': statusNames[key] + ': ' + count
          }));
        }
        legend.append($('<div>', { class: 'chart-legend-item' })
          .append($('<strong>').text(count))
          .append(document.createTextNode(statusNames[key])));
      });
      $(container).empty().append(progress, legend).attr('aria-label', 'Task status chart: ' + progress.attr('aria-label'));
    }

    async function loadTasks() {
      if (loading) {
        reloadRequested = true;
        return;
      }
      loading = true;
      $('#refresh-button').prop('disabled', true).text('Refreshing\u2026');
      $('#tasks-table').attr('aria-busy', 'true');
      $('#table-status').text('Loading tasks.');
      try {
        var result = await $.ajax({ url: 'api/tasks', dataType: 'json', cache: false });
        if (!Array.isArray(result)) throw new Error('Unexpected task response');
        tasks = result;
        renderTasks();
        var fallbackCounts = { TODO: 0, IN_PROGRESS: 0, DONE: 0 };
        tasks.forEach(function (task) { if (Object.prototype.hasOwnProperty.call(fallbackCounts, task.status)) fallbackCounts[task.status]++; });
        try {
          var statistics = await $.ajax({ url: 'api/tasks/statistics', dataType: 'json', cache: false });
          if (!statistics || !Object.keys(fallbackCounts).every(function (key) { return typeof statistics[key] === 'number'; })) throw new Error('Unexpected statistics response');
          updateOverview(statistics, false);
        } catch (error) {
          updateOverview(fallbackCounts, true);
        }
      } catch (xhr) {
        $('#table-status').text('Tasks could not be loaded.');
        $('#overview-note').text('Could not refresh the workspace. Use Refresh to try again.');
        notify(errorMessage(xhr, 'Tasks could not be loaded. Please try Refresh again.'), 'danger');
      } finally {
        loading = false;
        $('#tasks-table').attr('aria-busy', 'false');
        $('#refresh-button').prop('disabled', false).text('Refresh');
        if (reloadRequested) {
          reloadRequested = false;
          loadTasks();
        }
      }
    }

    function showTimestamp(selector, value) {
      var date = value ? new Date(value) : null;
      var element = $(selector);
      if (date && !Number.isNaN(date.getTime())) {
        var hasTimezone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(value);
        var options = { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' };
        if (hasTimezone) options.timeZoneName = 'short';
        element.attr('datetime', hasTimezone ? date.toISOString() : value)
          .text(new Intl.DateTimeFormat(undefined, options).format(date) + (hasTimezone ? '' : ' (server local time)'));
      } else {
        element.removeAttr('datetime').text('Not available');
      }
    }

    function openTask(task, trigger) {
      editingId = task ? task.id : null;
      returnFocus = trigger;
      $('#task-form')[0].reset();
      $('#task-form .is-invalid').removeClass('is-invalid').removeAttr('aria-invalid');
      $('#form-error').prop('hidden', true).text('');
      $('#task-modal-title').text(task ? 'Edit task' : 'New task');
      $('#save-task-button').text(task ? 'Save changes' : 'Create task');
      $('#task-title').val(task ? task.title : '');
      $('#task-status').val(task ? task.status : 'TODO');
      $('#task-priority').val(task ? task.priority : 'MEDIUM');
      $('#task-due-date').val(task && task.dueDate ? task.dueDate : '');
      $('#task-timestamps').prop('hidden', !task);
      showTimestamp('#task-created-at', task && task.createdAt);
      showTimestamp('#task-updated-at', task && task.updatedAt);
      $('#task-description').val(task ? plainDescription(task.description) : '');
      taskModal.show();
    }

    taskModalElement.addEventListener('shown.bs.modal', function () { $('#task-title').trigger('focus'); });
    taskModalElement.addEventListener('hide.bs.modal', function (event) { if (saving) event.preventDefault(); });
    taskModalElement.addEventListener('hidden.bs.modal', function () {
      if (returnFocus && returnFocus.isConnected) returnFocus.focus();
      else $('#new-task-button').trigger('focus');
    });
    deleteModalElement.addEventListener('shown.bs.modal', function () { $('#cancel-delete-button').trigger('focus'); });
    deleteModalElement.addEventListener('hide.bs.modal', function (event) { if (deleting) event.preventDefault(); });
    deleteModalElement.addEventListener('hidden.bs.modal', function () {
      if (returnFocus && returnFocus.isConnected) returnFocus.focus();
      else $('#new-task-button').trigger('focus');
    });
    $('#new-task-button').on('click', function () { openTask(null, this); });
    $('#refresh-button').on('click', loadTasks);
    $('#tasks-table').on('click', 'button[data-action]', function () {
      var id = $(this).closest('tr').attr('data-task-id');
      var task = tasks.find(function (item) { return String(item.id) === id; });
      if (!task) return;
      if ($(this).data('action') === 'edit') {
        openTask(task, this);
      } else {
        deletingTask = task;
        returnFocus = this;
        $('#delete-message').text('Delete \u201c' + task.title + '\u201d?');
        $('#delete-error').prop('hidden', true).text('');
        deleteModal.show();
      }
    });

    $('#task-form').on('submit', async function (event) {
      event.preventDefault();
      if (saving) return;
      var title = String($('#task-title').val()).trim();
      var dueDate = String($('#task-due-date').val()).trim();
      var invalidDate = dueDate && !validDueDate(dueDate);
      $('#task-title').toggleClass('is-invalid', !title || title.length > 150).attr('aria-invalid', !title || title.length > 150 ? 'true' : 'false');
      $('#task-due-date').toggleClass('is-invalid', !!invalidDate).attr('aria-invalid', invalidDate ? 'true' : 'false');
      if (!title || title.length > 150 || invalidDate) {
        $('#form-error').text(!title ? 'Please enter a task title.' : title.length > 150 ? 'Use no more than 150 characters for the title.' : 'Enter a valid due date using yyyy-mm-dd.').prop('hidden', false);
        $(!title || title.length > 150 ? '#task-title' : '#task-due-date').trigger('focus');
        return;
      }
      saving = true;
      $('#form-error').prop('hidden', true);
      $('#save-task-button').prop('disabled', true).text('Saving\u2026');
      try {
        await mutate(editingId === null ? 'api/tasks' : 'api/tasks/' + encodeURIComponent(editingId), editingId === null ? 'POST' : 'PUT', {
          title: title,
          description: escapeHtml($('#task-description').val()),
          status: $('#task-status').val(),
          priority: $('#task-priority').val(),
          dueDate: dueDate || null
        });
        saving = false;
        taskModal.hide();
        notify(editingId === null ? 'Task created.' : 'Task updated.');
        await loadTasks();
      } catch (xhr) {
        $('#form-error').text(errorMessage(xhr, 'The task could not be saved. Your changes are still here; please try again.')).prop('hidden', false);
        if (xhr.status === 401) notify(errorMessage(xhr, ''), 'danger');
      } finally {
        saving = false;
        $('#save-task-button').prop('disabled', false).text(editingId === null ? 'Create task' : 'Save changes');
      }
    });

    $('#confirm-delete-button').on('click', async function () {
      if (deleting || !deletingTask) return;
      deleting = true;
      $(this).prop('disabled', true).text('Deleting\u2026');
      try {
        await mutate('api/tasks/' + encodeURIComponent(deletingTask.id), 'DELETE');
        deleting = false;
        deleteModal.hide();
        notify('Task deleted.');
        await loadTasks();
      } catch (xhr) {
        $('#delete-error').text(errorMessage(xhr, 'The task could not be deleted. Please try again.')).prop('hidden', false);
        if (xhr.status === 401) notify(errorMessage(xhr, ''), 'danger');
      } finally {
        deleting = false;
        $('#confirm-delete-button').prop('disabled', false).text('Delete task');
      }
    });

    $('#logout-button').on('click', async function () {
      $(this).prop('disabled', true);
      try {
        await mutate('logout', 'POST');
        window.location.assign('login');
      } catch (xhr) {
        notify(errorMessage(xhr, 'Sign out failed. Please try again.'), 'danger');
        $(this).prop('disabled', false);
      }
    });
    loadTasks();
  });
})(window.jQuery);
