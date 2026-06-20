'use strict';

class TodoApp {
    constructor() {
        this.todos     = this._load();
        this.filter    = 'all';
        this.editingId = null;

        this.$form      = document.getElementById('todo-form');
        this.$input     = document.getElementById('todo-input');
        this.$list      = document.getElementById('todo-list');
        this.$footer    = document.getElementById('footer');
        this.$stats     = document.getElementById('stats-text');
        this.$remaining = document.getElementById('remaining-count');
        this.$filterBtns = document.querySelectorAll('.filter-btn');
        this.$clearBtn  = document.getElementById('clear-completed');

        this._bind();
        this._render();
    }

    // ── Storage ──────────────────────────────────────────────

    _load() {
        try {
            return JSON.parse(localStorage.getItem('todos') || '[]');
        } catch {
            return [];
        }
    }

    _save() {
        localStorage.setItem('todos', JSON.stringify(this.todos));
    }

    _uid() {
        return Date.now().toString(36) + Math.random().toString(36).slice(2);
    }

    // ── Mutations ─────────────────────────────────────────────

    _add(text) {
        text = text.trim();
        if (!text) return;
        this.todos.unshift({ id: this._uid(), text, completed: false, createdAt: Date.now() });
        this._save();
        this._render();
    }

    _toggle(id) {
        this.todos = this.todos.map(t =>
            t.id === id ? { ...t, completed: !t.completed } : t
        );
        this._save();
        this._render();
    }

    _update(id, text) {
        text = text.trim();
        if (!text) { this._delete(id); return; }
        this.todos = this.todos.map(t => t.id === id ? { ...t, text } : t);
        this.editingId = null;
        this._save();
        this._render();
    }

    _delete(id) {
        this.todos = this.todos.filter(t => t.id !== id);
        this._save();
        this._render();
    }

    _clearCompleted() {
        this.todos = this.todos.filter(t => !t.completed);
        this._save();
        this._render();
    }

    // ── Event wiring ──────────────────────────────────────────

    _bind() {
        this.$form.addEventListener('submit', e => {
            e.preventDefault();
            this._add(this.$input.value);
            this.$input.value = '';
        });

        this.$filterBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                this.filter = btn.dataset.filter;
                this.$filterBtns.forEach(b => b.classList.toggle('active', b === btn));
                this._render();
            });
        });

        this.$clearBtn.addEventListener('click', () => this._clearCompleted());
    }

    // ── Rendering ─────────────────────────────────────────────

    _filtered() {
        if (this.filter === 'active')    return this.todos.filter(t => !t.completed);
        if (this.filter === 'completed') return this.todos.filter(t =>  t.completed);
        return this.todos;
    }

    _escape(str) {
        return str
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    _makeTodoEl(todo) {
        const li = document.createElement('li');
        li.className = `todo-item${todo.completed ? ' completed' : ''}`;
        li.dataset.id = todo.id;

        if (this.editingId === todo.id) {
            li.innerHTML = `
                <div class="edit-mode">
                    <input class="edit-input" type="text" value="${this._escape(todo.text)}" aria-label="タスクを編集">
                    <div class="edit-actions">
                        <button class="save-btn">保存</button>
                        <button class="cancel-btn">キャンセル</button>
                    </div>
                </div>`;

            const input = li.querySelector('.edit-input');

            // Auto-focus after paint
            requestAnimationFrame(() => { input.focus(); input.select(); });

            const commit = () => this._update(todo.id, input.value);
            const cancel = () => { this.editingId = null; this._render(); };

            input.addEventListener('keydown', e => {
                if (e.key === 'Enter')  commit();
                if (e.key === 'Escape') cancel();
            });
            li.querySelector('.save-btn').addEventListener('click', commit);
            li.querySelector('.cancel-btn').addEventListener('click', cancel);

        } else {
            li.innerHTML = `
                <label class="todo-label">
                    <input class="todo-checkbox" type="checkbox" ${todo.completed ? 'checked' : ''} aria-label="${this._escape(todo.text)}">
                    <span class="checkmark"></span>
                    <span class="todo-text">${this._escape(todo.text)}</span>
                </label>
                <div class="todo-actions">
                    <button class="icon-btn edit"   title="編集">✏️</button>
                    <button class="icon-btn delete" title="削除">🗑️</button>
                </div>`;

            li.querySelector('.todo-checkbox').addEventListener('change', () => this._toggle(todo.id));
            li.querySelector('.icon-btn.edit').addEventListener('click', () => {
                this.editingId = todo.id;
                this._render();
            });
            li.querySelector('.icon-btn.delete').addEventListener('click', () => this._delete(todo.id));

            // Double-click on text to edit
            li.querySelector('.todo-text').addEventListener('dblclick', () => {
                this.editingId = todo.id;
                this._render();
            });
        }

        return li;
    }

    _render() {
        const filtered  = this._filtered();
        const total     = this.todos.length;
        const done      = this.todos.filter(t => t.completed).length;
        const remaining = total - done;

        // Header stats
        this.$stats.textContent = total ? `${total}件のタスク` : '';

        // Footer
        this.$footer.hidden = total === 0;
        this.$remaining.textContent = `${remaining}件が未完了`;

        // List
        this.$list.innerHTML = '';

        if (filtered.length === 0) {
            const li = document.createElement('li');
            li.className = 'empty-state';
            li.textContent =
                this.filter === 'active'    ? '未完了のタスクはありません。' :
                this.filter === 'completed' ? '完了済みのタスクはありません。' :
                                              'タスクがありません。上のフォームから追加してください。';
            this.$list.appendChild(li);
        } else {
            const frag = document.createDocumentFragment();
            filtered.forEach(t => frag.appendChild(this._makeTodoEl(t)));
            this.$list.appendChild(frag);
        }
    }
}

document.addEventListener('DOMContentLoaded', () => new TodoApp());
