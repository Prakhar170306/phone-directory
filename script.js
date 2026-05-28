/**
 * ═══════════════════════════════════════════════════════════════
 *  Phone Directory Management System
 *  Data Structure: Doubly Linked List (DLL)
 *  Pure JavaScript · ES6 Classes · localStorage Persistence
 * ═══════════════════════════════════════════════════════════════
 */

// ─────────────────────────────────────────────
//  NODE CLASS — single element of the DLL
// ─────────────────────────────────────────────
class Node {
  /**
   * @param {Object} data - { id, name, phone, email, address }
   */
  constructor(data) {
    this.data = data; // contact payload
    this.next = null; // pointer to next node
    this.prev = null; // pointer to previous node
  }
}

// ─────────────────────────────────────────────
//  DOUBLY LINKED LIST CLASS
// ─────────────────────────────────────────────
class DoublyLinkedList {
  constructor() {
    this.head = null; // first node
    this.tail = null; // last node
    this.size = 0;    // total nodes
    this._nextId = 1; // auto-increment ID counter
  }

  /* ═══ INSERT at tail ═══ */
  append(contactData) {
    // assign a unique ID
    contactData.id = this._nextId++;
    const newNode = new Node(contactData);

    if (!this.head) {
      // list is empty — new node becomes both head and tail
      this.head = newNode;
      this.tail = newNode;
    } else {
      // link new node after current tail
      newNode.prev = this.tail;
      this.tail.next = newNode;
      this.tail = newNode;
    }
    this.size++;
    return newNode;
  }

  /* ═══ DELETE by ID ═══ */
  deleteById(id) {
    let current = this.head;

    // traverse forward until we find the matching ID
    while (current) {
      if (current.data.id === id) {
        // re-link previous node
        if (current.prev) {
          current.prev.next = current.next;
        } else {
          this.head = current.next; // deleting head
        }

        // re-link next node
        if (current.next) {
          current.next.prev = current.prev;
        } else {
          this.tail = current.prev; // deleting tail
        }

        this.size--;
        return current.data;
      }
      current = current.next;
    }
    return null; // not found
  }

  /* ═══ UPDATE by ID ═══ */
  updateById(id, newData) {
    let current = this.head;

    while (current) {
      if (current.data.id === id) {
        // preserve the original ID
        current.data = { ...newData, id };
        return current.data;
      }
      current = current.next;
    }
    return null;
  }

  /* ═══ FIND by ID ═══ */
  findById(id) {
    let current = this.head;
    while (current) {
      if (current.data.id === id) return current;
      current = current.next;
    }
    return null;
  }

  /* ═══ SEARCH by query (name or phone) ═══ */
  search(query) {
    const results = [];
    const q = query.toLowerCase().trim();
    if (!q) return results;

    let current = this.head;
    while (current) {
      const { name, phone } = current.data;
      if (
        name.toLowerCase().includes(q) ||
        phone.toLowerCase().includes(q)
      ) {
        results.push(current.data);
      }
      current = current.next;
    }
    return results;
  }

  /* ═══ TRAVERSE FORWARD → collect all data ═══ */
  toArray() {
    const arr = [];
    let current = this.head;
    while (current) {
      arr.push(current.data);
      current = current.next;
    }
    return arr;
  }

  /* ═══ SERIALIZE to JSON (for localStorage) ═══ */
  serialize() {
    return JSON.stringify({
      contacts: this.toArray(),
      nextId: this._nextId,
    });
  }

  /* ═══ DESERIALIZE from JSON ═══ */
  static deserialize(json) {
    const dll = new DoublyLinkedList();
    try {
      const { contacts, nextId } = JSON.parse(json);
      contacts.forEach((c) => {
        const node = new Node(c);
        if (!dll.head) {
          dll.head = node;
          dll.tail = node;
        } else {
          node.prev = dll.tail;
          dll.tail.next = node;
          dll.tail = node;
        }
        dll.size++;
      });
      dll._nextId = nextId || (contacts.length ? Math.max(...contacts.map((c) => c.id)) + 1 : 1);
    } catch {
      // corrupt data — start fresh
    }
    return dll;
  }
}

// ─────────────────────────────────────────────
//  APPLICATION CONTROLLER
// ─────────────────────────────────────────────
class PhoneDirectoryApp {
  constructor() {
    // load from localStorage or create empty list
    const saved = localStorage.getItem('phone_directory_dll');
    this.dll = saved ? DoublyLinkedList.deserialize(saved) : new DoublyLinkedList();

    // DLL traversal pointer (used by the visualizer)
    this._currentNode = this.dll.head;

    // cache DOM references
    this._cacheDOM();

    // bind events
    this._bindEvents();

    // initial render
    this._render();
    this._renderVisualizer();
  }

  /* ── DOM References ── */
  _cacheDOM() {
    // add form
    this.addForm       = document.getElementById('add-form');
    this.inpName       = document.getElementById('inp-name');
    this.inpPhone      = document.getElementById('inp-phone');
    this.inpEmail      = document.getElementById('inp-email');
    this.inpAddress    = document.getElementById('inp-address');

    // search
    this.searchInput   = document.getElementById('search-input');

    // contacts container
    this.contactsEl    = document.getElementById('contacts-container');

    // stats
    this.countEl       = document.getElementById('contact-count');

    // confirm modal
    this.confirmOverlay = document.getElementById('confirm-overlay');
    this.confirmTitle   = document.getElementById('confirm-title');
    this.confirmMsg     = document.getElementById('confirm-msg');
    this.confirmOk      = document.getElementById('confirm-ok');
    this.confirmCancel  = document.getElementById('confirm-cancel');

    // edit modal
    this.editOverlay   = document.getElementById('edit-overlay');
    this.editForm      = document.getElementById('edit-form');
    this.editId        = document.getElementById('edit-id');
    this.editName      = document.getElementById('edit-name');
    this.editPhone     = document.getElementById('edit-phone');
    this.editEmail     = document.getElementById('edit-email');
    this.editAddress   = document.getElementById('edit-address');
    this.editCancel    = document.getElementById('edit-cancel');

    // DLL visualizer
    this.dllStrip      = document.getElementById('dll-visualizer');
    this.btnHead       = document.getElementById('dll-head');
    this.btnPrev       = document.getElementById('dll-prev');
    this.btnNext       = document.getElementById('dll-next');
    this.btnTail       = document.getElementById('dll-tail');

    // toast container
    this.toastContainer = document.getElementById('toast-container');
  }

  /* ── Event Bindings ── */
  _bindEvents() {
    // add contact
    this.addForm.addEventListener('submit', (e) => {
      e.preventDefault();
      this._handleAdd();
    });

    // real-time search
    this.searchInput.addEventListener('input', () => this._handleSearch());

    // confirm modal buttons
    this.confirmCancel.addEventListener('click', () => this._closeConfirm());
    this.confirmOverlay.addEventListener('click', (e) => {
      if (e.target === this.confirmOverlay) this._closeConfirm();
    });

    // edit modal
    this.editForm.addEventListener('submit', (e) => {
      e.preventDefault();
      this._handleUpdate();
    });
    this.editCancel.addEventListener('click', () => this._closeEdit());
    this.editOverlay.addEventListener('click', (e) => {
      if (e.target === this.editOverlay) this._closeEdit();
    });

    // DLL traversal buttons
    this.btnHead.addEventListener('click', () => this._traverseTo('head'));
    this.btnTail.addEventListener('click', () => this._traverseTo('tail'));
    this.btnPrev.addEventListener('click', () => this._traverseTo('prev'));
    this.btnNext.addEventListener('click', () => this._traverseTo('next'));

    // keyboard: Escape closes modals
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this._closeConfirm();
        this._closeEdit();
      }
    });
  }

  // ═══════════════════════════════════════════
  //  CRUD HANDLERS
  // ═══════════════════════════════════════════

  /* ── ADD ── */
  _handleAdd() {
    const name    = this.inpName.value.trim();
    const phone   = this.inpPhone.value.trim();
    const email   = this.inpEmail.value.trim();
    const address = this.inpAddress.value.trim();

    if (!name || !phone) {
      this._toast('Name and Phone are required.', 'error');
      return;
    }

    this.dll.append({ name, phone, email, address });
    this._save();
    this.addForm.reset();

    // point traversal to the new tail
    this._currentNode = this.dll.tail;

    this._render();
    this._renderVisualizer();
    this._toast(`Contact "${name}" added successfully!`, 'success');
  }

  /* ── DELETE (with confirmation) ── */
  _requestDelete(id) {
    const node = this.dll.findById(id);
    if (!node) return;

    this.confirmTitle.textContent = 'Delete Contact?';
    this.confirmMsg.textContent = `Are you sure you want to delete "${node.data.name}"? This cannot be undone.`;
    this.confirmOverlay.classList.remove('hidden');

    // one-time handler for the OK button
    const handler = () => {
      this.dll.deleteById(id);
      this._save();

      // fix traversal pointer
      if (this._currentNode && this._currentNode.data.id === id) {
        this._currentNode = this.dll.head;
      }

      this._render();
      this._renderVisualizer();
      this._toast(`"${node.data.name}" deleted.`, 'success');
      this._closeConfirm();
      this.confirmOk.removeEventListener('click', handler);
    };

    // remove any previously attached handler, then attach
    this.confirmOk.replaceWith(this.confirmOk.cloneNode(true));
    this.confirmOk = document.getElementById('confirm-ok');
    this.confirmOk.addEventListener('click', handler);
  }

  /* ── EDIT (open modal) ── */
  _openEdit(id) {
    const node = this.dll.findById(id);
    if (!node) return;

    this.editId.value      = id;
    this.editName.value    = node.data.name;
    this.editPhone.value   = node.data.phone;
    this.editEmail.value   = node.data.email || '';
    this.editAddress.value = node.data.address || '';

    this.editOverlay.classList.remove('hidden');
    this.editName.focus();
  }

  /* ── UPDATE (save edits) ── */
  _handleUpdate() {
    const id      = parseInt(this.editId.value, 10);
    const name    = this.editName.value.trim();
    const phone   = this.editPhone.value.trim();
    const email   = this.editEmail.value.trim();
    const address = this.editAddress.value.trim();

    if (!name || !phone) {
      this._toast('Name and Phone are required.', 'error');
      return;
    }

    const updated = this.dll.updateById(id, { name, phone, email, address });
    if (updated) {
      this._save();
      this._render();
      this._renderVisualizer();
      this._closeEdit();
      this._toast(`"${name}" updated successfully!`, 'success');
    }
  }

  /* ── SEARCH (real-time) ── */
  _handleSearch() {
    const query = this.searchInput.value.trim();
    if (!query) {
      this._render();
      return;
    }

    const results = this.dll.search(query);
    this._renderCards(results, true);
  }

  // ═══════════════════════════════════════════
  //  RENDERING
  // ═══════════════════════════════════════════

  /* ── render full contact list ── */
  _render() {
    const all = this.dll.toArray();
    this.countEl.textContent = this.dll.size;
    this._renderCards(all, false);
  }

  /* ── render contact cards ── */
  _renderCards(contacts, isSearch) {
    if (contacts.length === 0) {
      this.contactsEl.innerHTML = isSearch
        ? `<div class="no-results">
             <h3>No contacts match your search</h3>
             <p>Try a different name or phone number.</p>
           </div>`
        : `<div class="empty-state">
             <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" class="empty-icon">
               <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
               <circle cx="9" cy="7" r="4"/>
               <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>
             </svg>
             <h3>No contacts yet</h3>
             <p>Add your first contact using the form on the left.</p>
           </div>`;
      return;
    }

    this.contactsEl.innerHTML = contacts
      .map((c, i) => this._cardHTML(c, i))
      .join('');

    // attach card button handlers via delegation
    this.contactsEl.querySelectorAll('[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = parseInt(btn.dataset.id, 10);
        if (btn.dataset.action === 'edit')   this._openEdit(id);
        if (btn.dataset.action === 'delete') this._requestDelete(id);
      });
    });
  }

  /* ── single card HTML ── */
  _cardHTML(contact, index) {
    const initials = contact.name
      .split(' ')
      .map((w) => w[0])
      .join('')
      .substring(0, 2);

    // generate a subtle hue shift per card
    const hue = (contact.id * 47) % 360;

    return `
      <div class="contact-card" data-card-id="${contact.id}" style="animation-delay:${index * 40}ms;--card-hue:${hue}">
        <span class="card-id">ID #${contact.id}</span>
        <div class="card-avatar" style="background:linear-gradient(135deg, hsl(${hue},65%,55%), hsl(${(hue + 40) % 360},65%,65%))">${initials}</div>
        <div class="card-name">${this._esc(contact.name)}</div>
        <div class="card-detail">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92Z"/></svg>
          ${this._esc(contact.phone)}
        </div>
        ${contact.email ? `
        <div class="card-detail">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
          ${this._esc(contact.email)}
        </div>` : ''}
        ${contact.address ? `
        <div class="card-detail">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
          ${this._esc(contact.address)}
        </div>` : ''}
        <div class="card-actions">
          <button class="btn btn--edit" data-action="edit" data-id="${contact.id}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;height:14px"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5Z"/></svg>
            Edit
          </button>
          <button class="btn btn--delete" data-action="delete" data-id="${contact.id}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;height:14px"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
            Delete
          </button>
        </div>
      </div>`;
  }

  // ═══════════════════════════════════════════
  //  DLL VISUALIZER
  // ═══════════════════════════════════════════

  /* ── render the horizontal strip of nodes ── */
  _renderVisualizer() {
    if (this.dll.size === 0) {
      this.dllStrip.innerHTML = '<p class="empty-msg">Add contacts to see the linked list</p>';
      return;
    }

    let html = '<span class="dll-null">null</span><span class="dll-arrow"> ← </span>';
    let current = this.dll.head;

    while (current) {
      const isActive = this._currentNode && this._currentNode.data.id === current.data.id;
      const firstName = current.data.name.split(' ')[0];
      html += `
        <div class="dll-node ${isActive ? 'active' : ''}" data-vis-id="${current.data.id}">
          <span class="node-name">${this._esc(firstName)}</span>
          <span>#${current.data.id}</span>
        </div>`;
      if (current.next) {
        html += '<span class="dll-arrow"> ⇄ </span>';
      }
      current = current.next;
    }

    html += '<span class="dll-arrow"> → </span><span class="dll-null">null</span>';
    this.dllStrip.innerHTML = html;

    // click on a node in the visualizer → highlight its card
    this.dllStrip.querySelectorAll('.dll-node').forEach((el) => {
      el.addEventListener('click', () => {
        const id = parseInt(el.dataset.visId, 10);
        this._currentNode = this.dll.findById(id);
        this._renderVisualizer();
        this._highlightCard(id);
      });
    });

    // scroll the active node into view
    const activeEl = this.dllStrip.querySelector('.dll-node.active');
    if (activeEl) {
      activeEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }

  /* ── traverse to head / tail / prev / next ── */
  _traverseTo(direction) {
    if (this.dll.size === 0) {
      this._toast('List is empty.', 'info');
      return;
    }

    switch (direction) {
      case 'head':
        this._currentNode = this.dll.head;
        break;
      case 'tail':
        this._currentNode = this.dll.tail;
        break;
      case 'prev':
        if (this._currentNode && this._currentNode.prev) {
          this._currentNode = this._currentNode.prev;
        } else {
          this._toast('Already at the head of the list.', 'info');
          return;
        }
        break;
      case 'next':
        if (this._currentNode && this._currentNode.next) {
          this._currentNode = this._currentNode.next;
        } else {
          this._toast('Already at the tail of the list.', 'info');
          return;
        }
        break;
    }

    this._renderVisualizer();

    // highlight the corresponding card
    if (this._currentNode) {
      this._highlightCard(this._currentNode.data.id);
    }
  }

  /* ── highlight a specific contact card ── */
  _highlightCard(id) {
    // remove any existing highlight
    document.querySelectorAll('.contact-card.highlight').forEach((el) => el.classList.remove('highlight'));

    const card = document.querySelector(`[data-card-id="${id}"]`);
    if (card) {
      card.classList.add('highlight');
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });

      // auto-remove highlight after animation
      setTimeout(() => card.classList.remove('highlight'), 1500);
    }
  }

  // ═══════════════════════════════════════════
  //  MODALS & TOASTS
  // ═══════════════════════════════════════════

  _closeConfirm() {
    this.confirmOverlay.classList.add('hidden');
  }

  _closeEdit() {
    this.editOverlay.classList.add('hidden');
  }

  /**
   * Show a toast notification
   * @param {string} message
   * @param {'success'|'error'|'info'} type
   */
  _toast(message, type = 'info') {
    const icons = {
      success: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="toast-icon"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="M22 4 12 14.01l-3-3"/></svg>',
      error:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="toast-icon"><circle cx="12" cy="12" r="10"/><path d="m15 9-6 6M9 9l6 6"/></svg>',
      info:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="toast-icon"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>',
    };

    const el = document.createElement('div');
    el.className = `toast toast--${type}`;
    el.innerHTML = `${icons[type] || icons.info}<span>${this._esc(message)}</span>`;
    this.toastContainer.appendChild(el);

    // auto-dismiss after 3 seconds
    setTimeout(() => {
      el.classList.add('out');
      el.addEventListener('animationend', () => el.remove());
    }, 3000);
  }

  // ═══════════════════════════════════════════
  //  HELPERS
  // ═══════════════════════════════════════════

  /* ── persist to localStorage ── */
  _save() {
    localStorage.setItem('phone_directory_dll', this.dll.serialize());
  }

  /* ── escape HTML to prevent XSS ── */
  _esc(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }
}

// ─────────────────────────────────────────────
//  BOOTSTRAP — start the app on DOM ready
// ─────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  window.app = new PhoneDirectoryApp();
});
