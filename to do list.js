document.addEventListener('DOMContentLoaded', () => {
  // Sélection des éléments du DOM
  const form = document.getElementById('todo-form')
  const input = document.getElementById('todo-input')
  const categorySelect = document.getElementById('todo-category')
  const prioritySelect = document.getElementById('todo-priority')
  const dateInput = document.getElementById('todo-date')

  const searchInput = document.getElementById('search-input')
  const filterBtns = document.querySelectorAll('.filter-btn')
  const todoList = document.getElementById('todo-list')
  const emptyState = document.getElementById('empty-state')
  const tasksCounter = document.getElementById('tasks-counter')
  const clearCompletedBtn = document.getElementById('clear-completed')
  const template = document.getElementById('todo-item-template')

  // État de l'application (chargé depuis localStorage ou initialisé à vide)
  let tasks = JSON.parse(localStorage.getItem('pro_todos')) || []
  let currentFilter = 'all'
  let searchQuery = ''

  // Libellés lisibles pour les badges
  const categoryLabels = {
    perso: 'Personnel',
    travail: 'Travail',
    courses: 'Courses',
    urgent: 'Urgent'
  }

  const priorityLabels = {
    basse: 'Basse',
    moyenne: 'Moyenne',
    haute: 'Haute'
  }

  // --- FONCTIONS PRINCIPALES ---

  // Sauvegarde dans le navigateur
  function saveTasks () {
    localStorage.setItem('pro_todos', JSON.stringify(tasks))
  }

  // Formate la date YYYY-MM-DD en DD/MM/YYYY
  function formatDate (dateString) {
    if (!dateString) return ''
    const [year, month, day] = dateString.split('-')
    return `${day}/${month}/${year}`
  }

  // Met à jour le compteur de tâches restantes

  function updateStats () {
    const total = tasks.length

    const completed = tasks.filter(task => task.completed).length

    const active = total - completed

    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const late = tasks.filter(
      task =>
        !task.completed &&
        task.dueDate &&
        new Date(task.dueDate + 'T00:00:00') < today
    ).length

    document.getElementById('stat-total').textContent = total

    document.getElementById('stat-completed').textContent = completed

    document.getElementById('stat-active').textContent = active

    document.getElementById('stat-late').textContent = late
  }

  function updateCounter () {
    const activeCount = tasks.filter(task => !task.completed).length
    tasksCounter.textContent = `${activeCount} tâche(s) restante(s)`
  }

  function updateProgress () {
    const total = tasks.length
    const completed = tasks.filter(task => task.completed).length

    const percent = total === 0 ? 0 : Math.round((completed / total) * 100)

    document.getElementById('progress-bar').style.width = percent + '%'

    document.getElementById('progress-percent').textContent = percent + '%'

    document.getElementById(
      'progress-text'
    ).textContent = `${completed} / ${total} tâches terminées`
  }

  // Affiche les tâches filtrées dans le DOM
  function renderTasks () {
    todoList.innerHTML = ''

    // Filtrage par statut et par recherche texte
    const filteredTasks = tasks.filter(task => {
      const matchesFilter =
        currentFilter === 'all' ||
        (currentFilter === 'active' && !task.completed) ||
        (currentFilter === 'completed' && task.completed)

      const matchesSearch = task.text
        .toLowerCase()
        .includes(searchQuery.toLowerCase())

      return matchesFilter && matchesSearch
    })

    // Affichage ou masquage du message "liste vide"
    if (filteredTasks.length === 0) {
      emptyState.style.display = 'block'
    } else {
      emptyState.style.display = 'none'
    }

    // Création des éléments à partir du <template>
    filteredTasks.forEach(task => {
      const clone = template.content.cloneNode(true)
      const li = clone.querySelector('.todo-item')
      const checkbox = clone.querySelector('.todo-checkbox')
      const label = clone.querySelector('.todo-text')
      const categoryBadge = clone.querySelector('.category-badge')
      const priorityBadge = clone.querySelector('.priority-badge')
      const dueDateEl = clone.querySelector('.due-date')
      const editBtn = clone.querySelector('.btn-edit')
      const deleteBtn = clone.querySelector('.btn-delete')

      // Attributs et classes de base
      li.dataset.id = task.id
      li.classList.add(`priority-${task.priority}`)
      if (task.completed) li.classList.add('completed')

      // Case à cocher et intitulé
      const checkboxId = `task-${task.id}`
      checkbox.id = checkboxId
      checkbox.checked = task.completed
      label.setAttribute('for', checkboxId)
      label.textContent = task.text

      // Badges catégorie & priorité
      categoryBadge.textContent = categoryLabels[task.category] || task.category
      categoryBadge.classList.add(`category-${task.category}`)
      priorityBadge.textContent = priorityLabels[task.priority] || task.priority

      // Date d'échéance
      if (task.dueDate) {
        dueDateEl.setAttribute('datetime', task.dueDate)
        dueDateEl.textContent = `Échéance : ${formatDate(task.dueDate)}`
      } else {
        dueDateEl.remove()
      }

      // Événements de la tâche
      checkbox.addEventListener('change', () => toggleTask(task.id))
      deleteBtn.addEventListener('click', () => deleteTask(task.id))
      editBtn.addEventListener('click', () => editTask(task.id))

      todoList.appendChild(clone)
    })

    updateCounter()
    updateProgress()
    updateStats()
    renderCalendar()
    renderProjects()
    renderNotifications()
  }

  // --- ACTIONS SUR LES TÂCHES ---

  // Ajouter une tâche
  function addTask (event) {
    event.preventDefault()
    const text = input.value.trim()
    if (!text) {
      input.focus()
      return
    }

    const newTask = {
      id: Date.now(),
      text,
      category: categorySelect.value,
      priority: prioritySelect.value,
      dueDate: dateInput.value,
      projectId: document.getElementById('todo-project').value,
      completed: false
    }

    tasks.unshift(newTask) // Ajoute en haut de la liste
    saveTasks()
    renderTasks()

    // Réinitialise le formulaire
    form.reset()
    prioritySelect.value = 'moyenne'
    input.focus()
  }

  // Cocher / décocher une tâche
  function toggleTask (id) {
    tasks = tasks.map(task =>
      task.id === id ? { ...task, completed: !task.completed } : task
    )
    saveTasks()
    renderTasks()
  }

  // Supprimer une tâche
  function deleteTask (id) {
    tasks = tasks.filter(task => task.id !== id)
    saveTasks()
    renderTasks()
  }

  // Modifier l'intitulé d'une tâche
  function editTask (id) {
    const task = tasks.find(t => t.id === id)
    if (!task) return

    const newText = prompt('Modifier la tâche :', task.text)
    if (newText !== null && newText.trim() !== '') {
      task.text = newText.trim()
      saveTasks()
      renderTasks()
    }
  }

  // Supprimer toutes les tâches terminées
  function clearCompleted () {
    tasks = tasks.filter(task => !task.completed)
    saveTasks()
    renderTasks()
  }

  // --- ÉCOUTEURS D'ÉVÉNEMENTS ---

  form.addEventListener('submit', addTask)

  // Recherche en temps réel
  searchInput.addEventListener('input', event => {
    searchQuery = event.target.value
    renderTasks()
  })

  // Filtres (Toutes / En cours / Terminées)
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'))
      btn.classList.add('active')
      currentFilter = btn.dataset.filter
      renderTasks()
    })
  })

  clearCompletedBtn.addEventListener('click', clearCompleted)

  // Initialisation au chargement de la page

  // ORDR. — Calendrier interactif

  let calendarDate = new Date()

  function getDateKey (date) {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')

    return `${year}-${month}-${day}`
  }

  let selectedDate = getDateKey(new Date())

  function renderCalendar () {
    const year = calendarDate.getFullYear()
    const month = calendarDate.getMonth()

    const calendarDays = document.getElementById('calendar-days')

    document.getElementById('calendar-month').textContent =
      calendarDate.toLocaleDateString('fr-FR', {
        month: 'long',
        year: 'numeric'
      })

    calendarDays.innerHTML = ''

    const firstDay = (new Date(year, month, 1).getDay() + 6) % 7

    const totalDays = new Date(year, month + 1, 0).getDate()

    for (let i = 0; i < firstDay; i++) {
      calendarDays.appendChild(document.createElement('div'))
    }

    for (let day = 1; day <= totalDays; day++) {
      const date = new Date(year, month, day)
      const dateKey = getDateKey(date)

      const cell = document.createElement('button')

      cell.className = 'calendar-day'
      cell.type = 'button'
      cell.textContent = day
      cell.setAttribute('aria-label', date.toLocaleDateString('fr-FR', { dateStyle: 'full' }))
      cell.setAttribute('aria-pressed', String(dateKey === selectedDate))

      if (dateKey === getDateKey(new Date())) {
        cell.classList.add('today')
      }

      if (dateKey === selectedDate) {
        cell.classList.add('selected')
      }

      const dayTasks = tasks.filter(task => task.dueDate === dateKey)

      const dots = document.createElement('div')
      dots.className = 'calendar-dots'

      dayTasks.slice(0, 4).forEach(task => {
        const dot = document.createElement('span')

        dot.className = `calendar-dot dot-${task.priority}`

        dots.appendChild(dot)
      })

      cell.appendChild(dots)

      cell.addEventListener('click', () => {
        selectedDate = dateKey

        renderCalendar()
      })

      calendarDays.appendChild(cell)
    }

    renderCalendarEvents()
  }

  function renderCalendarEvents () {
    const events = document.getElementById('calendar-events')

    events.innerHTML = ''

    document.getElementById('selected-date').textContent = new Date(
      selectedDate + 'T00:00:00'
    ).toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long'
    })

    const dayTasks = tasks.filter(task => task.dueDate === selectedDate)

    if (dayTasks.length === 0) {
      const message = document.createElement('p')

      message.className = 'calendar-empty'
      message.textContent = 'Aucune tâche prévue.'

      events.appendChild(message)

      return
    }

    dayTasks.forEach(task => {
      const event = document.createElement('div')

      event.className = 'calendar-event'

      event.textContent = (task.completed ? '✓ ' : '○ ') + task.text

      events.appendChild(event)
    })
  }

  document.getElementById('prev-month').addEventListener('click', () => {
    calendarDate = new Date(
      calendarDate.getFullYear(),
      calendarDate.getMonth() - 1,
      1
    )

    selectedDate = getDateKey(calendarDate)

    renderCalendar()
  })

  document.getElementById('next-month').addEventListener('click', () => {
    calendarDate = new Date(
      calendarDate.getFullYear(),
      calendarDate.getMonth() + 1,
      1
    )

    selectedDate = getDateKey(calendarDate)

    renderCalendar()
  })

  // ORDR. — Gestion des projets

  let projects = JSON.parse(localStorage.getItem('ordr_projects')) || []

  const projectForm = document.getElementById('project-form')
  const projectSelect = document.getElementById('todo-project')

  function saveProjects () {
    localStorage.setItem('ordr_projects', JSON.stringify(projects))
  }

  function renderProjects () {
    const list = document.getElementById('project-list')
    const previousSelection = projectSelect.value

    list.innerHTML = ''

    projectSelect.innerHTML = '<option value="">Aucun projet</option>'

    projects.forEach(project => {
      const option = document.createElement('option')
      option.value = project.id
      option.textContent = project.name
      projectSelect.appendChild(option)

      const projectTasks = tasks.filter(task => task.projectId === project.id)

      const total = projectTasks.length

      const completed = projectTasks.filter(task => task.completed).length

      const percent = total === 0 ? 0 : Math.round((completed / total) * 100)

      const card = document.createElement('article')
      card.className = 'project-card'

      const icon = document.createElement('div')
      icon.className = 'project-icon'
      icon.style.background = project.color

      const title = document.createElement('h3')
      title.textContent = project.name

      const description = document.createElement('p')
      description.textContent = project.description

      const stats = document.createElement('p')
      stats.textContent = `${completed} / ${total} tâches — ${percent}%`

      const track = document.createElement('div')
      track.className = 'project-track'

      const fill = document.createElement('div')
      fill.className = 'project-fill'
      fill.style.width = percent + '%'
      fill.style.background = project.color

      track.appendChild(fill)

      const deleteBtn = document.createElement('button')
      deleteBtn.className = 'project-delete'
      deleteBtn.textContent = 'Supprimer le projet'

      deleteBtn.addEventListener('click', () => {
        if (!confirm('Supprimer ce projet ?')) return

        projects = projects.filter(p => p.id !== project.id)

        tasks.forEach(task => {
          if (task.projectId === project.id) {
            task.projectId = ''
          }
        })

        saveProjects()
        saveTasks()
        renderTasks()
      })

      card.append(icon, title, description, stats, track, deleteBtn)

      list.appendChild(card)
    })

    projectSelect.value = previousSelection

    if (projectSelect.selectedIndex === -1) {
      projectSelect.value = ''
    }
  }

  projectForm.addEventListener('submit', event => {
    event.preventDefault()

    const name = document.getElementById('project-name').value.trim()

    if (!name) return

    const project = {
      id: String(Date.now()),
      name: name,
      description: document.getElementById('project-description').value,
      color: document.getElementById('project-color').value
    }

    projects.push(project)

    saveProjects()
    projectForm.reset()
    renderProjects()
  })

  // ORDR. — Gestion des habitudes

  let habits = JSON.parse(localStorage.getItem('ordr_habits')) || []

  const habitForm = document.getElementById('habit-form')

  function saveHabits () {
    localStorage.setItem('ordr_habits', JSON.stringify(habits))
  }

  function getWeekDates () {
    const monday = new Date()

    monday.setHours(0, 0, 0, 0)

    const offset = (monday.getDay() + 6) % 7

    monday.setDate(monday.getDate() - offset)

    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(monday)

      date.setDate(monday.getDate() + index)

      return date
    })
  }

  function getHabitStreak (habit) {
    let streak = 0

    const date = new Date()

    if (!habit.completedDates.includes(getDateKey(date))) {
      date.setDate(date.getDate() - 1)
    }

    while (habit.completedDates.includes(getDateKey(date))) {
      streak++
      date.setDate(date.getDate() - 1)
    }

    return streak
  }

  function renderHabits () {
    const list = document.getElementById('habit-list')

    list.innerHTML = ''

    const today = getDateKey(new Date())

    const weekDates = getWeekDates()

    const completedToday = habits.filter(habit =>
      habit.completedDates.includes(today)
    ).length

    const percent =
      habits.length === 0
        ? 0
        : Math.round((completedToday / habits.length) * 100)

    document.getElementById('habit-percent').textContent = percent + '%'

    document.getElementById('habit-progress').style.width = percent + '%'

    document.getElementById(
      'habit-summary-text'
    ).textContent = `${completedToday} / ${habits.length} habitudes réalisées`

    habits.forEach(habit => {
      const card = document.createElement('article')
      card.className = 'habit-card'

      const header = document.createElement('div')
      header.className = 'habit-header'

      const title = document.createElement('h3')
      title.textContent = habit.name

      const remove = document.createElement('button')
      remove.className = 'habit-delete'
      remove.textContent = 'Supprimer'

      remove.addEventListener('click', () => {
        if (!confirm('Supprimer cette habitude ?')) return

        habits = habits.filter(h => h.id !== habit.id)

        saveHabits()
        renderHabits()
      })

      header.append(title, remove)

      const week = document.createElement('div')
      week.className = 'habit-week'

      weekDates.forEach(date => {
        const key = getDateKey(date)

        const wrapper = document.createElement('div')
        wrapper.className = 'habit-day-wrapper'

        const label = document.createElement('span')
        label.className = 'habit-day-label'

        label.textContent = date.toLocaleDateString('fr-FR', {
          weekday: 'short'
        })

        const button = document.createElement('button')

        button.className = 'habit-day'
        button.type = 'button'

        button.disabled = key > today

        const done = habit.completedDates.includes(key)

        button.textContent = done ? '✓' : date.getDate()

        button.setAttribute('aria-pressed', String(done))
        button.setAttribute('aria-label', habit.name + ' — ' + date.toLocaleDateString('fr-FR', { dateStyle: 'full' }))

        if (done) {
          button.classList.add('done')
          button.style.background = habit.color
        }

        button.addEventListener('click', () => {
          if (habit.completedDates.includes(key)) {
            habit.completedDates = habit.completedDates.filter(d => d !== key)
          } else {
            habit.completedDates.push(key)
          }

          saveHabits()
          renderHabits()
        })

        wrapper.append(label, button)
        week.appendChild(wrapper)
      })

      const details = document.createElement('div')
      details.className = 'habit-details'

      const streak = document.createElement('span')

      streak.textContent = `🔥 Série : ${getHabitStreak(habit)} jour(s)`

      const weekly = document.createElement('span')

      const completedWeek = weekDates.filter(date =>
        habit.completedDates.includes(getDateKey(date))
      ).length

      weekly.textContent = `${completedWeek} / 7 jours cette semaine`

      details.append(streak, weekly)

      card.append(header, week, details)

      list.appendChild(card)
    })
  }

  habitForm.addEventListener('submit', event => {
    event.preventDefault()

    const name = document.getElementById('habit-name').value.trim()

    if (!name) return

    habits.push({
      id: String(Date.now()),
      name: name,
      color: document.getElementById('habit-color').value,
      completedDates: []
    })

    saveHabits()

    habitForm.reset()

    renderHabits()
  })

  // ORDR. — Gestion des objectifs

  let goals = JSON.parse(localStorage.getItem('ordr_goals')) || []

  const goalForm = document.getElementById('goal-form')

  function saveGoals () {
    localStorage.setItem('ordr_goals', JSON.stringify(goals))
  }

  function updateGoalStats () {
    const completed = goals.filter(goal => goal.progress === 100).length

    const average =
      goals.length === 0
        ? 0
        : Math.round(
            goals.reduce((sum, goal) => sum + goal.progress, 0) / goals.length
          )

    document.getElementById('goal-active').textContent =
      goals.length - completed

    document.getElementById('goal-completed').textContent = completed

    document.getElementById('goal-average').textContent = average + '%'
  }

  function renderGoals () {
    const list = document.getElementById('goal-list')

    list.innerHTML = ''

    goals.forEach(goal => {
      const card = document.createElement('article')
      card.className = 'goal-card'

      if (goal.progress === 100) {
        card.classList.add('goal-finished')
      }

      const period = document.createElement('span')
      period.className = 'goal-period'
      period.textContent = goal.period

      const title = document.createElement('h3')
      title.textContent = goal.name

      const description = document.createElement('p')
      description.textContent = goal.description

      const deadline = document.createElement('p')

      deadline.textContent = goal.date
        ? 'Échéance : ' + formatDate(goal.date)
        : 'Sans échéance'

      const value = document.createElement('div')
      value.className = 'goal-value'
      value.textContent = goal.progress + '%'

      const progress = document.createElement('input')

      progress.type = 'range'
      progress.min = '0'
      progress.max = '100'
      progress.step = '5'
      progress.value = goal.progress
      progress.className = 'goal-progress'
      progress.setAttribute('aria-label', 'Progression de ' + goal.name)

      const status = document.createElement('p')

      status.textContent =
        goal.progress === 100 ? '✓ Objectif atteint' : 'En cours de réalisation'

      progress.addEventListener('input', () => {
        goal.progress = Number(progress.value)

        value.textContent = goal.progress + '%'

        status.textContent =
          goal.progress === 100
            ? '✓ Objectif atteint'
            : 'En cours de réalisation'

        card.classList.toggle('goal-finished', goal.progress === 100)

        saveGoals()
        updateGoalStats()
      })

      const remove = document.createElement('button')

      remove.className = 'goal-delete'
      remove.textContent = 'Supprimer'

      remove.addEventListener('click', () => {
        if (!confirm('Supprimer cet objectif ?')) return

        goals = goals.filter(item => item.id !== goal.id)

        saveGoals()
        renderGoals()
      })

      card.append(
        period,
        title,
        description,
        deadline,
        value,
        progress,
        status,
        remove
      )

      list.appendChild(card)
    })

    updateGoalStats()
  }

  goalForm.addEventListener('submit', event => {
    event.preventDefault()

    const name = document.getElementById('goal-name').value.trim()

    if (!name) return

    goals.push({
      id: String(Date.now()),
      name: name,
      description: document.getElementById('goal-description').value,
      period: document.getElementById('goal-period').value,
      date: document.getElementById('goal-date').value,
      progress: 0
    })

    saveGoals()
    goalForm.reset()
    renderGoals()
  })

  // ORDR. — Concentration

  let focusHistory = JSON.parse(localStorage.getItem('ordr_focus')) || []

  let focusMinutes = 25
  let focusRemaining = 25 * 60
  let focusTimer = null
  let focusDeadline = 0

  const focusStart = document.getElementById('focus-start')
  const focusReset = document.getElementById('focus-reset')
  const focusModes = document.querySelectorAll('.focus-mode')

  function updateFocusDisplay () {
    const minutes = Math.floor(focusRemaining / 60)
    const seconds = focusRemaining % 60

    document.getElementById('focus-time').textContent =
      String(minutes).padStart(2, '0') + ':' + String(seconds).padStart(2, '0')

    const percent = (1 - focusRemaining / (focusMinutes * 60)) * 100

    document.getElementById(
      'focus-circle'
    ).style.background = `conic-gradient(white ${percent}%, #383838 ${percent}%)`
  }

  function resetFocus () {
    clearInterval(focusTimer)
    focusTimer = null

    focusRemaining = focusMinutes * 60

    focusStart.textContent = 'Démarrer'

    document.getElementById('focus-status').textContent = 'Prêt à commencer'

    updateFocusDisplay()
  }

  function finishFocus () {
    clearInterval(focusTimer)
    focusTimer = null

    focusRemaining = 0

    focusStart.textContent = 'Démarrer'

    document.getElementById('focus-status').textContent = 'Session terminée !'

    if (focusMinutes !== 5) {
      focusHistory.unshift({
        date: getDateKey(new Date()),
        minutes: focusMinutes,
        time: new Date().toLocaleTimeString('fr-FR', {
          hour: '2-digit',
          minute: '2-digit'
        })
      })

      localStorage.setItem('ordr_focus', JSON.stringify(focusHistory))

      renderFocusHistory()
    }

    updateFocusDisplay()
    notifyFocusEnd()
  }

  focusStart.addEventListener('click', () => {
    if (focusTimer !== null) {
      focusRemaining = Math.max(
        0,
        Math.ceil((focusDeadline - Date.now()) / 1000)
      )

      if (focusRemaining === 0) {
        finishFocus()
        return
      }

      clearInterval(focusTimer)
      focusTimer = null

      focusStart.textContent = 'Reprendre'

      document.getElementById('focus-status').textContent = 'En pause'

      updateFocusDisplay()

      return
    }

    if (focusRemaining === 0) {
      focusRemaining = focusMinutes * 60
    }

    focusDeadline = Date.now() + focusRemaining * 1000

    focusStart.textContent = 'Suspendre'

    document.getElementById('focus-status').textContent =
      focusMinutes === 5 ? 'Pause en cours' : 'Concentration en cours'

    updateFocusDisplay()

    focusTimer = setInterval(() => {
      focusRemaining = Math.max(
        0,
        Math.ceil((focusDeadline - Date.now()) / 1000)
      )

      updateFocusDisplay()

      if (focusRemaining === 0) {
        finishFocus()
      }
    }, 250)
  })

  focusReset.addEventListener('click', resetFocus)

  focusModes.forEach(button => {
    button.addEventListener('click', () => {
      focusModes.forEach(item => item.classList.remove('active'))

      button.classList.add('active')

      focusMinutes = Number(button.dataset.minutes)

      resetFocus()
    })
  })

  function renderFocusHistory () {
    const today = getDateKey(new Date())

    const todaySessions = focusHistory.filter(session => session.date === today)

    const total = todaySessions.reduce(
      (sum, session) => sum + session.minutes,
      0
    )

    document.getElementById('focus-sessions').textContent = todaySessions.length

    document.getElementById('focus-total').textContent =
      total >= 60 ? `${Math.floor(total / 60)} h ${total % 60}` : `${total} min`

    const historyList = document.getElementById('focus-history')

    historyList.innerHTML = ''

    if (focusHistory.length === 0) {
      historyList.textContent = 'Aucune session enregistrée.'
      return
    }

    focusHistory.slice(0, 15).forEach(session => {
      const item = document.createElement('div')
      item.className = 'focus-history-item'

      const title = document.createElement('strong')

      title.textContent = `Concentration — ${session.minutes} min`

      const date = document.createElement('span')

      date.textContent = formatDate(session.date) + ' à ' + session.time

      item.append(title, date)

      historyList.appendChild(item)
    })
  }

  // ORDR. — Gestion des notes

  let notes = JSON.parse(localStorage.getItem('ordr_notes')) || []

  let editingNoteId = null

  const noteForm = document.getElementById('note-form')
  const noteTitle = document.getElementById('note-title')
  const noteContent = document.getElementById('note-content')
  const noteSearch = document.getElementById('note-search')
  const noteSubmit = document.getElementById('note-submit')
  const noteCancel = document.getElementById('note-cancel')

  function saveNotes () {
    localStorage.setItem('ordr_notes', JSON.stringify(notes))
  }

  function resetNoteForm () {
    editingNoteId = null

    noteForm.reset()

    noteSubmit.textContent = '+ Enregistrer la note'

    noteCancel.hidden = true
  }

  function renderNotes () {
    const list = document.getElementById('note-list')

    list.innerHTML = ''

    const query = noteSearch.value.toLowerCase()

    const filteredNotes = notes
      .filter(
        note =>
          note.title.toLowerCase().includes(query) ||
          note.content.toLowerCase().includes(query)
      )
      .sort(
        (a, b) =>
          Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt
      )

    document.getElementById(
      'notes-counter'
    ).textContent = `${filteredNotes.length} note(s)`

    if (filteredNotes.length === 0) {
      const empty = document.createElement('p')

      empty.className = 'notes-empty'
      empty.textContent = 'Aucune note à afficher.'

      list.appendChild(empty)

      return
    }

    filteredNotes.forEach(note => {
      const card = document.createElement('article')
      card.className = 'note-card'

      if (note.pinned) {
        card.classList.add('pinned')
      }

      const header = document.createElement('div')
      header.className = 'note-header'

      const label = document.createElement('span')
      label.className = 'note-label'

      label.textContent = note.pinned ? 'NOTE ÉPINGLÉE' : 'NOTE PERSONNELLE'

      const pin = document.createElement('button')
      pin.className = 'note-pin'

      pin.textContent = note.pinned ? 'Désépingler' : 'Épingler'

      pin.addEventListener('click', () => {
        note.pinned = !note.pinned

        saveNotes()
        renderNotes()
      })

      header.append(label, pin)

      const title = document.createElement('h3')
      title.textContent = note.title

      const content = document.createElement('p')
      content.className = 'note-body'
      content.textContent = note.content

      const date = document.createElement('span')
      date.className = 'note-date'

      date.textContent =
        'Modifiée le ' + new Date(note.updatedAt).toLocaleDateString('fr-FR')

      const actions = document.createElement('div')
      actions.className = 'note-actions'

      const edit = document.createElement('button')
      edit.className = 'note-edit'
      edit.textContent = 'Modifier'

      edit.addEventListener('click', () => {
        editingNoteId = note.id

        noteTitle.value = note.title
        noteContent.value = note.content

        noteSubmit.textContent = 'Enregistrer les modifications'

        noteCancel.hidden = false

        noteForm.scrollIntoView({
          behavior: 'smooth'
        })

        noteTitle.focus()
      })

      const remove = document.createElement('button')
      remove.className = 'note-delete'
      remove.textContent = 'Supprimer'

      remove.addEventListener('click', () => {
        if (!confirm('Supprimer cette note ?')) return

        notes = notes.filter(item => item.id !== note.id)

        if (editingNoteId === note.id) {
          resetNoteForm()
        }

        saveNotes()
        renderNotes()
      })

      actions.append(edit, remove)

      card.append(header, title, content, date, actions)

      list.appendChild(card)
    })
  }

  noteForm.addEventListener('submit', event => {
    event.preventDefault()

    const title = noteTitle.value.trim()
    const content = noteContent.value.trim()

    if (!title) return

    if (editingNoteId !== null) {
      const note = notes.find(item => item.id === editingNoteId)

      if (note) {
        note.title = title
        note.content = content
        note.updatedAt = Date.now()
      }
    } else {
      notes.push({
        id: String(Date.now()),

        title: title,

        content: content,

        pinned: false,

        updatedAt: Date.now()
      })
    }

    saveNotes()
    resetNoteForm()
    renderNotes()
  })

  noteSearch.addEventListener('input', renderNotes)

  noteCancel.addEventListener('click', resetNoteForm)

  // ORDR. — Navigation dynamique

  const navigationLinks = document.querySelectorAll('.sidebar nav a')

  const appSections = document.querySelectorAll('.container > section')

  const dashboardSection = document.querySelector('.dashboard')

  const pageTitle = document.querySelector('.container header h1')

  const pageDescription = document.querySelector('.container header > p')

  const pageInformation = {
    parametres: ['Paramètres.', 'Un espace qui te ressemble.'],
    accueil: ['Mon espace.', 'Construire. Avancer. Accomplir.'],

    taches: ['Mes tâches.', 'Transforme tes intentions en actions.'],

    progression: ['Ma progression.', 'Chaque action compte.'],

    calendrier: ['Mon calendrier.', 'Anticipe. Organise. Avance.'],

    projets: ['Mes projets.', 'Donne une structure à tes ambitions.'],

    habitudes: ['Mes habitudes.', 'La discipline se construit chaque jour.'],

    objectifs: ['Mes objectifs.', 'Transforme tes ambitions en réalité.'],

    concentration: ['Concentration.', 'Une chose à la fois.'],

    notes: ['Mes notes.', 'Un espace pour tes pensées.']
  }

  function navigateTo (page) {
    if (!Object.hasOwn(pageInformation, page)) {
      page = 'accueil'
    }

    appSections.forEach(section => {
      section.hidden = true
    })

    if (page === 'accueil') {
      document.getElementById('home-overview').hidden = false

      dashboardSection.hidden = false

      document.getElementById('progression').hidden = false
    } else {
      const section = document.getElementById(page)

      if (section) {
        section.hidden = false
      }
    }

    pageTitle.textContent = pageInformation[page][0]

    pageDescription.textContent = pageInformation[page][1]

    navigationLinks.forEach(link => {
      const active = link.getAttribute('href') === '#' + page

      link.classList.toggle('active', active)

      if (active) {
        link.setAttribute('aria-current', 'page')
      } else {
        link.removeAttribute('aria-current')
      }
    })

    document.title = 'ORDR. — ' + pageInformation[page][0]
    updateStats()
    if (page === 'habitudes') renderHabits()
    if (page === 'concentration') renderFocusHistory()
    if (page === 'calendrier') renderCalendar()
    if (page === 'accueil') {
      renderHome()
    }
    window.scrollTo({
      top: 0,
      behavior: 'instant'
    })
  }

  function readCurrentPage () {
    const page = window.location.hash.slice(1)

    navigateTo(page || 'accueil')
  }

  document.querySelectorAll('.sidebar a[href^="#"]').forEach(link => {
    link.addEventListener('click', event => {
      event.preventDefault()

      const page = link.getAttribute('href').slice(1)

      if (window.location.hash === '#' + page) {
        navigateTo(page)
      } else {
        window.location.hash = page
      }
    })
  })

  window.addEventListener('hashchange', readCurrentPage)

  // ORDR. — Tableau de bord personnel

  function renderHome () {
    const now = new Date()
    const today = getDateKey(now)
    const hour = now.getHours()

    // Message d'accueil

    const greeting = hour < 18 ? 'Bonjour.' : 'Bonsoir.'

    pageTitle.textContent = ordrSettings.name
      ? `${greeting.replace('.', '')}, ${ordrSettings.name}.`
      : greeting

    pageDescription.textContent = 'Une nouvelle journée pour avancer.'

    document.getElementById('home-date').textContent = now.toLocaleDateString(
      'fr-FR',
      {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      }
    )

    // Tâches du jour

    const todayTasks = tasks.filter(
      task => task.dueDate === today && !task.completed
    )

    document.getElementById('home-tasks').textContent = todayTasks.length

    // Habitudes

    const completedHabits = habits.filter(habit =>
      habit.completedDates.includes(today)
    ).length

    document.getElementById(
      'home-habits'
    ).textContent = `${completedHabits}/${habits.length}`

    const habitPercent = habits.length
      ? Math.round((completedHabits / habits.length) * 100)
      : 0

    // Projets en cours

    const activeProjects = projects.filter(project => {
      const relatedTasks = tasks.filter(task => task.projectId === project.id)

      return (
        relatedTasks.length === 0 || relatedTasks.some(task => !task.completed)
      )
    })

    document.getElementById('home-projects').textContent = activeProjects.length

    // Concentration

    const focusTotal = focusHistory
      .filter(session => session.date === today)
      .reduce((sum, session) => sum + session.minutes, 0)

    document.getElementById('home-focus').textContent =
      focusTotal >= 60
        ? `${Math.floor(focusTotal / 60)} h ${focusTotal % 60}`
        : `${focusTotal} min`

    // Progression des objectifs

    const goalPercent = goals.length
      ? Math.round(
          goals.reduce((sum, goal) => sum + goal.progress, 0) / goals.length
        )
      : 0

    document.getElementById('home-habit-percent').textContent =
      habitPercent + '%'

    document.getElementById('home-habit-bar').style.width = habitPercent + '%'

    document.getElementById('home-goal-percent').textContent = goalPercent + '%'

    document.getElementById('home-goal-bar').style.width = goalPercent + '%'

    // Priorités

    const priorities = tasks.filter(
      task =>
        !task.completed &&
        ((task.dueDate && task.dueDate <= today) ||
          (!task.dueDate && task.priority === 'haute'))
    )

    const priorityOrder = {
      haute: 0,
      moyenne: 1,
      basse: 2
    }

    priorities.sort(
      (a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]
    )

    const list = document.getElementById('home-priorities')

    list.innerHTML = ''

    if (priorities.length === 0) {
      const empty = document.createElement('p')

      empty.textContent = 'Aucune priorité pour le moment.'

      empty.className = 'notes-empty'

      list.appendChild(empty)
    }

    priorities.slice(0, 5).forEach(task => {
      const card = document.createElement('article')

      card.className = 'home-priority priority-' + task.priority

      const title = document.createElement('strong')

      title.textContent = task.text

      const details = document.createElement('p')

      details.textContent =
        (categoryLabels[task.category] || task.category) +
        ' — ' +
        (priorityLabels[task.priority] || task.priority)

      card.append(title, details)

      list.appendChild(card)
    })
  }

  // ORDR. — Paramètres personnels

  let ordrSettings = {
    name: '',
    color: 'mono',
    focus: '25',
    ...JSON.parse(localStorage.getItem('ordr_settings') || '{}')
  }

  function initializeSettings () {
    const settingsForm = document.getElementById('settings-form')

    const settingsName = document.getElementById('settings-name')

    const settingsColor = document.getElementById('settings-color')

    const settingsTheme = document.getElementById('settings-theme')

    const settingsFocus = document.getElementById('settings-focus')

    settingsName.value = ordrSettings.name
    settingsColor.value = ordrSettings.color
    settingsFocus.value = ordrSettings.focus

    document.body.dataset.accent = ordrSettings.color

    settingsTheme.value = document.body.classList.contains('dark-mode')
      ? 'dark'
      : 'light'

    const defaultFocus = document.querySelector(
      `.focus-mode[data-minutes="${ordrSettings.focus}"]`
    )

    if (defaultFocus) {
      defaultFocus.click()
    }

    themeToggle.addEventListener('click', () => {
      settingsTheme.value = document.body.classList.contains('dark-mode')
        ? 'dark'
        : 'light'
    })

    settingsForm.addEventListener('submit', event => {
      event.preventDefault()

      const desiredDark = settingsTheme.value === 'dark'

      const currentDark = document.body.classList.contains('dark-mode')

      if (desiredDark !== currentDark) {
        themeToggle.click()
      }

      ordrSettings = {
        name: settingsName.value.trim(),
        color: settingsColor.value,
        focus: settingsFocus.value
      }

      localStorage.setItem('ordr_settings', JSON.stringify(ordrSettings))

      document.body.dataset.accent = ordrSettings.color

      document.getElementById('settings-message').textContent =
        '✓ Préférences enregistrées.'
    })
  }

  // ORDR. — Sauvegarde et restauration

  const backupDefaults = {
    pro_todos: [],
    ordr_projects: [],
    ordr_habits: [],
    ordr_goals: [],
    ordr_focus: [],
    ordr_notes: [],
    ordr_settings: {
      name: '',
      color: 'mono',
      focus: '25'
    },
    theme: 'light'
  }

  function exportData () {
    try {
      const data = {}

      Object.keys(backupDefaults).forEach(key => {
        const saved = localStorage.getItem(key)

        data[key] =
          saved === null
            ? backupDefaults[key]
            : key === 'theme'
            ? saved
            : JSON.parse(saved)
      })

      const backup = {
        application: 'ORDR',
        version: 1,
        exportedAt: new Date().toISOString(),
        data: data
      }

      const blob = new Blob([JSON.stringify(backup, null, 2)], {
        type: 'application/json'
      })

      const url = URL.createObjectURL(blob)

      const link = document.createElement('a')

      link.href = url

      link.download = 'ORDR-sauvegarde-' + getDateKey(new Date()) + '.json'

      document.body.appendChild(link)

      link.click()

      link.remove()

      setTimeout(() => {
        URL.revokeObjectURL(url)
      }, 1000)

      document.getElementById('backup-message').textContent =
        '✓ Sauvegarde préparée.'
    } catch (error) {
      alert('Impossible de créer la sauvegarde.')
    }
  }

  // Vérifie chaque donnée avant de remplacer le stockage local.
  function validateBackup (backup) {
    if (!backup || backup.application !== 'ORDR' || backup.version !== 1 ||
        !backup.data || typeof backup.data !== 'object') return false

    const data = backup.data
    const isText = value => typeof value === 'string'
    const isId = value => (typeof value === 'string' && value.length > 0) ||
      (Number.isSafeInteger(value) && value >= 0)
    const isColor = value => isText(value) && /^#[0-9a-f]{6}$/i.test(value)
    const isDate = value => {
      if (!isText(value) || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
      const date = new Date(value + 'T00:00:00Z')
      return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
    }
    const optionalDate = value => value === '' || isDate(value)
    const uniqueIds = items => new Set(items.map(item => String(item.id))).size === items.length
    const categories = ['perso', 'travail', 'courses', 'urgent']
    const priorities = ['basse', 'moyenne', 'haute']

    return Object.keys(backupDefaults).every(key => {
      const value = data[key]
      if (key === 'theme') return ['light', 'dark'].includes(value)
      if (key === 'ordr_settings') {
        return !!value && isText(value.name) &&
          ['mono', 'green', 'wine', 'blue', 'purple'].includes(value.color) &&
          ['25', '50'].includes(value.focus)
      }
      if (!Array.isArray(value)) return false
      if (!value.every(item => item && typeof item === 'object' && !Array.isArray(item))) return false
      if (key !== 'ordr_focus' && !uniqueIds(value)) return false
      return value.every(item => {
        if (key !== 'ordr_focus' && !isId(item.id)) return false
        switch (key) {
          case 'pro_todos':
            return isText(item.text) && typeof item.completed === 'boolean' &&
              optionalDate(item.dueDate) && categories.includes(item.category) &&
              priorities.includes(item.priority) &&
              (item.projectId === undefined || isText(item.projectId))
          case 'ordr_projects':
            return isText(item.name) && isText(item.description) && isColor(item.color)
          case 'ordr_habits':
            return isText(item.name) && isColor(item.color) &&
              Array.isArray(item.completedDates) && item.completedDates.every(isDate)
          case 'ordr_goals':
            return isText(item.name) && isText(item.description) && optionalDate(item.date) &&
              ['Hebdomadaire', 'Mensuel', 'Annuel', 'Long terme'].includes(item.period) &&
              Number.isFinite(item.progress) && item.progress >= 0 && item.progress <= 100
          case 'ordr_focus':
            return isDate(item.date) && [25, 50].includes(item.minutes) && isText(item.time)
          case 'ordr_notes':
            return isText(item.title) && isText(item.content) && typeof item.pinned === 'boolean' &&
              Number.isFinite(item.updatedAt) && Number.isFinite(new Date(item.updatedAt).getTime())
          default:
            return false
        }
      })
    })
  }

  async function importData () {
    const file = document.getElementById('import-file').files[0]

    if (!file) {
      alert('Sélectionne un fichier de sauvegarde.')
      return
    }

    try {
      const content = await file.text()

      const backup = JSON.parse(content)

      if (!validateBackup(backup)) {
        alert('Ce fichier de sauvegarde est invalide.')
        return
      }

      const confirmed = confirm(
        'Remplacer toutes tes données actuelles ' + 'par cette sauvegarde ?'
      )

      if (!confirmed) return

      const previous = {}

      Object.keys(backupDefaults).forEach(key => {
        previous[key] = localStorage.getItem(key)
      })

      try {
        Object.keys(backupDefaults).forEach(key => {
          const value = backup.data[key]

          localStorage.setItem(
            key,
            key === 'theme' ? value : JSON.stringify(value)
          )
        })
      } catch (error) {
        Object.keys(previous).forEach(key => {
          if (previous[key] === null) {
            localStorage.removeItem(key)
          } else {
            localStorage.setItem(key, previous[key])
          }
        })

        throw error
      }

      alert('Tes données ont été restaurées.')

      window.location.reload()
    } catch (error) {
      alert('Impossible de restaurer cette sauvegarde.')
    }
  }

  document.getElementById('export-data').addEventListener('click', exportData)

  document.getElementById('import-data').addEventListener('click', importData)

  // ORDR. — Centre de notifications

  const notificationToggle = document.getElementById('notification-toggle')

  const notificationPanel = document.getElementById('notification-panel')

  let focusNotice = ''
  let audioContext = null
  let toastTimeout = null

  // Activation du son

  async function prepareNotificationSound () {
    try {
      const AudioClass = window.AudioContext || window.webkitAudioContext

      if (!AudioClass) return

      if (!audioContext) {
        audioContext = new AudioClass()
      }

      if (audioContext.state === 'suspended') {
        await audioContext.resume()
      }
    } catch (error) {
      console.warn('Son indisponible', error)
    }
  }

  // Création du signal sonore

  function playNotificationSound () {
    if (!audioContext || audioContext.state !== 'running') return

    const now = audioContext.currentTime

    const frequencies = [523.25, 659.25, 783.99]

    frequencies.forEach((frequency, index) => {
      const oscillator = audioContext.createOscillator()

      const gain = audioContext.createGain()

      const start = now + index * 0.18

      oscillator.type = 'sine'
      oscillator.frequency.value = frequency

      oscillator.connect(gain)
      gain.connect(audioContext.destination)

      gain.gain.setValueAtTime(0.0001, start)

      gain.gain.exponentialRampToValueAtTime(0.08, start + 0.03)

      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.5)

      oscillator.start(start)
      oscillator.stop(start + 0.5)
    })
  }

  // Alerte visuelle

  function showNotification (message) {
    const toast = document.getElementById('notification-toast')

    clearTimeout(toastTimeout)

    toast.textContent = message
    toast.hidden = false

    toastTimeout = setTimeout(() => {
      toast.hidden = true
    }, 5000)
  }

  // Affichage des notifications

  function renderNotifications () {
    const today = getDateKey(new Date())

    const list = document.getElementById('notification-list')

    const count = document.getElementById('notification-count')

    list.innerHTML = ''

    const notifications = []

    tasks.forEach(task => {
      if (task.completed || !task.dueDate) return

      if (task.dueDate < today) {
        notifications.push({
          title: 'Tâche en retard',
          text: task.text,
          type: 'late'
        })
      } else if (task.dueDate === today) {
        notifications.push({
          title: 'Échéance aujourd’hui',
          text: task.text,
          type: 'today'
        })
      }
    })

    if (focusNotice) {
      notifications.unshift({
        title: 'Session terminée',
        text: focusNotice,
        type: 'success'
      })
    }

    count.textContent = notifications.length

    count.hidden = notifications.length === 0

    if (notifications.length === 0) {
      const empty = document.createElement('p')

      empty.textContent = 'Tu es à jour. Aucune notification.'

      list.appendChild(empty)
    }

    notifications.forEach(notification => {
      const item = document.createElement('div')

      item.className = 'notification-item ' + notification.type

      const title = document.createElement('strong')

      title.textContent = notification.title

      const text = document.createElement('p')

      text.textContent = notification.text

      item.append(title, text)

      if (notification.type === 'success') {
        const dismiss = document.createElement('button')

        dismiss.className = 'notification-dismiss'
        dismiss.textContent = 'Marquer comme lu'

        dismiss.addEventListener('click', () => {
          focusNotice = ''
          renderNotifications()
        })

        item.appendChild(dismiss)
      }

      list.appendChild(item)
    })
  }

  // Ouverture du panneau

  notificationToggle.addEventListener('click', () => {
    notificationPanel.hidden = !notificationPanel.hidden

    notificationToggle.setAttribute(
      'aria-expanded',
      String(!notificationPanel.hidden)
    )

    renderNotifications()
  })

  // Fermer le panneau au clic extérieur ou avec Échap.
  function closeNotificationPanel () {
    notificationPanel.hidden = true
    notificationToggle.setAttribute('aria-expanded', 'false')
  }

  document.addEventListener('click', event => {
    if (!notificationPanel.hidden && !event.target.closest('.notification-wrapper')) {
      closeNotificationPanel()
    }
  })

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !notificationPanel.hidden) {
      closeNotificationPanel()
      notificationToggle.focus()
    }
  })

  // Fin du minuteur

  function notifyFocusEnd () {
    focusNotice =
      focusMinutes === 5
        ? 'Ta pause est terminée.'
        : `${focusMinutes} minutes de concentration accomplies.`

    try {
      playNotificationSound()
    } catch (error) {
      console.warn('Son indisponible', error)
    }

    showNotification(focusNotice)

    renderNotifications()
  }

  // Autorisation du son au démarrage

  focusStart.addEventListener('click', prepareNotificationSound)

  document.getElementById('test-sound').addEventListener('click', async () => {
    await prepareNotificationSound()

    playNotificationSound()

    showNotification(
      audioContext?.state === 'running'
        ? 'Test de notification.'
        : 'Son indisponible.'
    )
  })

  // Gestion du mode sombre

  const themeToggle = document.getElementById('theme-toggle')

  if (localStorage.getItem('theme') === 'dark') {
    document.body.classList.add('dark-mode')
    themeToggle.textContent = '☀️'
  }

  themeToggle.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode')

    const isDark = document.body.classList.contains('dark-mode')

    themeToggle.textContent = isDark ? '☀️' : '🌙'

    localStorage.setItem('theme', isDark ? 'dark' : 'light')
  })

  renderTasks()
  renderHabits()
  renderGoals()
  updateFocusDisplay()
  renderFocusHistory()
  renderNotes()
  initializeSettings()
  readCurrentPage()
  let lastRefreshDate = getDateKey(new Date())
  setInterval(() => {
    const today = getDateKey(new Date())
    if (today !== lastRefreshDate) {
      lastRefreshDate = today
      updateStats()
      renderHabits()
      renderCalendar()
      renderFocusHistory()
    }
    if (!document.getElementById('home-overview').hidden) renderHome()
    renderNotifications()
  }, 60000)
})
