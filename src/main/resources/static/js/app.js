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
    var editorPromise;

    if (!$.fn.DataTable || !$.fn.datepicker || !window.bootstrap || !window.moment || !window.d3) {
      notify('Some local application assets could not be loaded. Please reload the page or contact your administrator.', 'danger');
      $('#new-task-button, #refresh-button, #logout-button').prop('disabled', true);
      return;
    }

    // Keep jQuery UI widgets distinct from Bootstrap; Bootstrap uses only its native API.
    $.widget.bridge('uiButton', $.ui.button);
    $.widget.bridge('uiTooltip', $.ui.tooltip);
    $.fn.dataTable.ext.errMode = 'none';

    var taskModalElement = document.getElementById('task-modal');
    var deleteModalElement = document.getElementById('delete-modal');
    // TinyMCE's link/table dialogs live outside the Bootstrap modal.
    var taskModal = new bootstrap.Modal(taskModalElement, { focus: false });
    var deleteModal = new bootstrap.Modal(deleteModalElement);

    function escapeHtml(value) {
      return $('<span>').text(value == null ? '' : String(value)).html();
    }

    function plainDescription(value) {
      var fragment = document.createElement('template');
      fragment.innerHTML = String(value || '');
      fragment.content.querySelectorAll('script,style,iframe,object').forEach(function (node) { node.remove(); });
      return (fragment.content.textContent || '').replace(/\s+/g, ' ').trim();
    }

    // Rebuild stored markup before handing it to the legacy editor; never retain data-mce attributes.
    function safeEditorHtml(value) {
      var source = document.createElement('template');
      var output = document.createElement('div');
      source.innerHTML = String(value || '');
      var allowed = new Set('p br strong b em i u s ul ol li blockquote h2 h3 h4 a table thead tbody tfoot tr th td code pre span'.split(' '));
      var blocked = new Set('script style iframe object embed svg math template link meta base img video audio source form input button textarea select'.split(' '));
      function copy(node, parent) {
        if (node.nodeType === Node.TEXT_NODE) {
          parent.appendChild(document.createTextNode(node.textContent));
          return;
        }
        if (node.nodeType !== Node.ELEMENT_NODE) return;
        var tag = node.tagName.toLowerCase();
        if (blocked.has(tag)) return;
        var destination = parent;
        if (allowed.has(tag)) {
          destination = document.createElement(tag);
          if (tag === 'a' && node.hasAttribute('href')) {
            try {
              var href = new URL(node.getAttribute('href'), document.baseURI);
              if (['http:', 'https:', 'mailto:'].indexOf(href.protocol) !== -1) destination.setAttribute('href', node.getAttribute('href'));
            } catch (ignored) { /* Drop malformed URLs. */ }
          }
          if (tag === 'td' || tag === 'th') {
            ['colspan', 'rowspan'].forEach(function (name) {
              var number = Number(node.getAttribute(name));
              if (Number.isInteger(number) && number > 0 && number <= 100) destination.setAttribute(name, number);
            });
          }
          parent.appendChild(destination);
        }
        Array.from(node.childNodes).forEach(function (child) { copy(child, destination); });
      }
      Array.from(source.content.childNodes).forEach(function (node) { copy(node, output); });
      return output.innerHTML;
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

    function statusLabel(value, type) {
      if (type !== 'display') return statusNames[value] || String(value || '');
      var key = Object.prototype.hasOwnProperty.call(statusNames, value) ? value : 'TODO';
      return '<span class="ui label task-status status-' + key.toLowerCase() + '">' + escapeHtml(statusNames[value] || 'Unknown') + '</span>';
    }

    var table = $('#tasks-table').DataTable({
      data: [],
      pageLength: 10,
      lengthMenu: [10, 25, 50],
      order: [[3, 'asc']],
      autoWidth: false,
      language: {
        emptyTable: 'No tasks yet. Select \u201cNew task\u201d to get started.',
        zeroRecords: 'No tasks match your search or filters.',
        search: 'Search tasks:',
        lengthMenu: 'Show _MENU_ tasks',
        info: 'Showing _START_\u2013_END_ of _TOTAL_ tasks',
        infoEmpty: 'No tasks to show',
        infoFiltered: '(filtered from _MAX_ tasks)'
      },
      columns: [
        { data: 'title', render: function (value, type, row) {
          var description = plainDescription(row.description);
          if (type !== 'display') return String(value || '') + ' ' + description;
          return '<div class="task-title">' + escapeHtml(value) + '</div>' +
            (description ? '<div class="task-description">' + escapeHtml(description.length > 130 ? description.slice(0, 130) + '\u2026' : description) + '</div>' : '');
        } },
        { data: 'status', render: statusLabel },
        { data: 'priority', render: function (value, type) {
          var key = Object.prototype.hasOwnProperty.call(priorityNames, value) ? value : 'MEDIUM';
          if (type === 'sort' || type === 'type') return { HIGH: 0, MEDIUM: 1, LOW: 2 }[key];
          if (type !== 'display') return priorityNames[value] || '';
          return '<span class="priority priority-' + key.toLowerCase() + '">' + escapeHtml(priorityNames[value] || 'Unknown') + '</span>';
        } },
        { data: 'dueDate', defaultContent: '', render: function (value, type, row) {
          if (type === 'sort' || type === 'type') return value || '9999-12-31';
          if (!value) return type === 'display' ? '<span class="text-secondary">No due date</span>' : '';
          var date = moment(value, 'YYYY-MM-DD', true);
          if (!date.isValid()) return escapeHtml(value);
          var overdue = row.status !== 'DONE' && date.isBefore(moment(), 'day');
          return type === 'display' ? '<span class="' + (overdue ? 'due-overdue' : '') + '">' + escapeHtml(date.format('MMM D, YYYY')) + (overdue ? '<span class="visually-hidden"> (overdue)</span>' : '') + '</span>' : date.format('MMM D, YYYY');
        } },
        { data: null, orderable: false, searchable: false, render: function () {
          return '<button type="button" class="btn btn-outline-secondary row-action me-2" data-action="edit">Edit<span class="visually-hidden"> task</span></button><button type="button" class="btn btn-outline-danger row-action" data-action="delete">Delete<span class="visually-hidden"> task</span></button>';
        } }
      ]
    });

    // A table-specific predicate avoids changing the filters of other DataTables.
    $.fn.dataTable.ext.search.push(function (settings, data, index) {
      if (settings.nTable.id !== 'tasks-table') return true;
      var row = table.row(index).data();
      return (!$('#status-filter').val() || row.status === $('#status-filter').val()) &&
        (!$('#priority-filter').val() || row.priority === $('#priority-filter').val());
    });
    $('#status-filter, #priority-filter').on('change', function () { table.draw(); });
    $('#task-due-date').datepicker({ dateFormat: 'yy-mm-dd', changeMonth: true, changeYear: true, constrainInput: true });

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
      var width = Math.max(container.clientWidth, 240);
      var height = 165;
      var margin = { top: 22, right: 12, bottom: 30, left: 28 };
      var innerWidth = width - margin.left - margin.right;
      var innerHeight = height - margin.top - margin.bottom;
      var values = Object.keys(chartCounts).map(function (key) { return { key: key, count: chartCounts[key] }; });
      var description = values.map(function (item) { return statusNames[item.key] + ': ' + item.count; }).join(', ');
      d3.select(container).selectAll('*').remove();
      container.setAttribute('aria-label', description);
      var svg = d3.select(container).append('svg').attr('viewBox', '0 0 ' + width + ' ' + height).attr('aria-hidden', 'true');
      var plot = svg.append('g').attr('transform', 'translate(' + margin.left + ',' + margin.top + ')');
      var x = d3.scale.ordinal().domain(values.map(function (item) { return item.key; })).rangeRoundBands([0, innerWidth], 0.5);
      var maximum = Math.max(1, d3.max(values, function (item) { return item.count; }));
      var y = d3.scale.linear().domain([0, maximum]).nice().range([innerHeight, 0]);
      plot.append('g').attr('class', 'axis').call(d3.svg.axis().scale(y).orient('left').ticks(Math.min(maximum, 4)).tickFormat(d3.format('d')).tickSize(-innerWidth));
      plot.append('g').attr('class', 'axis').attr('transform', 'translate(0,' + innerHeight + ')').call(d3.svg.axis().scale(x).orient('bottom').tickSize(0).tickPadding(10).tickFormat(function (key) { return statusNames[key]; }));
      plot.selectAll('.bar').data(values).enter().append('rect').attr('class', 'bar').attr('x', function (item) { return x(item.key); }).attr('width', x.rangeBand()).attr('y', function (item) { return y(item.count); }).attr('height', function (item) { return innerHeight - y(item.count); }).attr('rx', 4).style('fill', function (item) { return { TODO: '#94a3b8', IN_PROGRESS: '#7770e7', DONE: '#36ad82' }[item.key]; });
      plot.selectAll('.bar-count').data(values).enter().append('text').attr('class', 'bar-count').attr('text-anchor', 'middle').attr('x', function (item) { return x(item.key) + x.rangeBand() / 2; }).attr('y', function (item) { return y(item.count) - 7; }).text(function (item) { return item.count; });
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
        table.clear().rows.add(tasks).draw(false);
        if (table.page.info().pages > 0 && table.page() >= table.page.info().pages) table.page('last').draw('page');
        $('#table-status').text(tasks.length + ' tasks loaded.');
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

    function ensureEditor() {
      if (editorPromise) return editorPromise;
      if (!window.tinymce) {
        editorPromise = Promise.resolve(null);
        notify('The rich-text editor could not load. You can still edit the description as plain text.', 'danger');
        return editorPromise;
      }
      editorPromise = tinymce.init({
        selector: '#task-description',
        base_url: 'vendor/tinymce',
        suffix: '.min',
        theme: 'silver',
        icons: 'default',
        skin: 'oxide',
        plugins: 'lists link table code wordcount paste',
        toolbar: 'undo redo | bold italic | bullist numlist | link table | removeformat code',
        menubar: false,
        branding: false,
        promotion: false,
        height: 260,
        resize: false,
        browser_spellcheck: true,
        iframe_attrs: { allow: 'unload' },
        convert_urls: false,
        paste_data_images: false,
        paste_block_drop: true,
        paste_preprocess: function (plugin, args) { args.content = safeEditorHtml(args.content); },
        valid_elements: 'p,br,strong,b,em,i,u,s,ul,ol,li,blockquote,h2,h3,h4,a[href|title],table,thead,tbody,tfoot,tr,th[colspan|rowspan],td[colspan|rowspan],code,pre,span',
        content_css: 'vendor/tinymce/skins/content/default/content.min.css',
        content_style: 'body { font-family: system-ui, sans-serif; font-size: 14px; }',
        setup: function (editor) {
          editor.on('init', function () { editor.getBody().setAttribute('aria-label', 'Task description'); });
          editor.on('BeforeSetContent', function (event) { event.content = safeEditorHtml(event.content); });
        }
      }).then(function (editors) { return editors[0]; }).catch(function () {
        notify('The rich-text editor could not load. You can still edit the description as plain text.', 'danger');
        $('#task-description').show();
        return null;
      });
      return editorPromise;
    }

    function showTimestamp(selector, value) {
      var date = value ? moment(value, moment.ISO_8601, true) : null;
      var element = $(selector);
      if (date && date.isValid()) {
        var hasTimezone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(value);
        element.attr('datetime', hasTimezone ? date.toISOString() : value).text(hasTimezone ?
          date.local().format('MMM D, YYYY [at] h:mm A [UTC]Z') :
          date.format('MMM D, YYYY [at] h:mm A') + ' (server local time)');
      } else {
        element.removeAttr('datetime').text('Not available');
      }
    }

    async function openTask(task, trigger) {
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
      var editor = await ensureEditor();
      if (editor) editor.setContent(safeEditorHtml(task ? task.description || '' : ''));
    }

    taskModalElement.addEventListener('shown.bs.modal', function () { $('#task-title').trigger('focus'); });
    taskModalElement.addEventListener('hide.bs.modal', function (event) { if (saving) event.preventDefault(); });
    taskModalElement.addEventListener('hidden.bs.modal', function () {
      if (returnFocus && returnFocus.isConnected) returnFocus.focus();
      else $('#new-task-button').trigger('focus');
    });
    taskModalElement.addEventListener('keydown', function (event) {
      if (event.key !== 'Tab') return;
      var focusable = Array.from(taskModalElement.querySelectorAll('a[href],button,input,select,textarea,iframe,[tabindex]')).filter(function (element) {
        return !element.disabled && element.tabIndex >= 0 && element.getClientRects().length;
      });
      var first = focusable[0];
      var last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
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
      var task = table.row($(this).closest('tr')).data();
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
      var invalidDate = dueDate && !moment(dueDate, 'YYYY-MM-DD', true).isValid();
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
        var editor = await ensureEditor();
        await mutate(editingId === null ? 'api/tasks' : 'api/tasks/' + encodeURIComponent(editingId), editingId === null ? 'POST' : 'PUT', {
          title: title,
          description: editor ? safeEditorHtml(editor.getContent()) : escapeHtml($('#task-description').val()),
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
    var resizeTimer;
    $(window).on('resize', function () { window.clearTimeout(resizeTimer); resizeTimer = window.setTimeout(drawChart, 150); });
    loadTasks();
  });
})(window.jQuery);
