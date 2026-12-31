import { useEffect, useState } from 'react'
import './App.css'

type TaskStatus = 'Pending' | 'In Progress' | 'Completed'

type ProjectStatus =
  | 'Not Started'
  | 'Active'
  | 'On Hold'
  | 'Completed'

type Category = {
  id: number
  name: string
  is_default: boolean
  created_at: string
}

type Project = {
  id: number
  name: string
  description: string | null
  start_date: string | null
  deadline: string | null
  status: ProjectStatus
  archived_at: string | null
  deleted_at: string | null
  created_at: string
  updated_at: string
}

type Task = {
  id: number
  title: string
  description: string | null
  deadline: string | null
  status: TaskStatus
  category_id: number
  project_id: number | null
  completed_at: string | null
  deleted_at: string | null
  created_at: string
  updated_at: string
}

type TaskData = {
  title: string
  description: string | null
  deadline: string | null
  status: TaskStatus
  category_id: number
  project_id: number | null
}

type ProjectData = {
  name: string
  description: string | null
  start_date: string | null
  deadline: string | null
  status: ProjectStatus
}

type AppData = {
  tasks: Task[]
  categories: Category[]
  projects: Project[]
}

type RecycleBinData = {
  tasks: Task[]
  projects: Project[]
}

async function getErrorMessage(response: Response): Promise<string> {
  try {
    const data = await response.json()

    if (typeof data.detail === 'string') {
      return data.detail
    }

    if (Array.isArray(data.detail)) {
      return data.detail
        .map((error: { msg?: string }) => error.msg ?? 'Invalid input')
        .join(', ')
    }
  } catch {
    return 'Something went wrong. Please try again.'
  }

  return 'Something went wrong. Please try again.'
}

async function fetchAppData(): Promise<AppData> {
  const [tasksResponse, categoriesResponse, projectsResponse] =
    await Promise.all([
      fetch('/tasks/'),
      fetch('/categories/'),
      fetch('/projects/'),
    ])

  if (!tasksResponse.ok) {
    throw new Error(await getErrorMessage(tasksResponse))
  }

  if (!categoriesResponse.ok) {
    throw new Error(await getErrorMessage(categoriesResponse))
  }

  if (!projectsResponse.ok) {
    throw new Error(await getErrorMessage(projectsResponse))
  }

  const tasks: Task[] = await tasksResponse.json()
  const categories: Category[] = await categoriesResponse.json()
  const projects: Project[] = await projectsResponse.json()

  return { tasks, categories, projects }
}

async function fetchRecycleBinData(): Promise<RecycleBinData> {
  const response = await fetch('/recycle-bin/')

  if (!response.ok) {
    throw new Error(await getErrorMessage(response))
  }

  return response.json()
}

function App() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [projects, setProjects] = useState<Project[]>([])

  const [taskView, setTaskView] = useState<'list' | 'kanban'>('list')

  const [currentPage, setCurrentPage] = useState<
    'dashboard' | 'tasks' | 'recycle-bin'
  >('dashboard')

  const [deletedItems, setDeletedItems] = useState<RecycleBinData>({
    tasks: [],
    projects: [],
  })

  const [loadingRecycleBin, setLoadingRecycleBin] = useState(false)
  const [recycleBinAction, setRecycleBinAction] = useState<string | null>(null)

  const [searchQuery, setSearchQuery] = useState('')

  const [filterCategoryId, setFilterCategoryId] = useState('all')
  const [filterProjectId, setFilterProjectId] = useState('all')
  const [filterStatus, setFilterStatus] = useState<'all' | TaskStatus>('all')

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [deadline, setDeadline] = useState('')
  const [categoryId, setCategoryId] = useState('1')
  const [projectId, setProjectId] = useState('')

  const [editingTaskId, setEditingTaskId] = useState<number | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [editDeadline, setEditDeadline] = useState('')
  const [editCategoryId, setEditCategoryId] = useState('')
  const [editProjectId, setEditProjectId] = useState('')

  const [newCategoryName, setNewCategoryName] = useState('')
  const [editingCategoryId, setEditingCategoryId] = useState<number | null>(
    null,
  )
  const [editCategoryName, setEditCategoryName] = useState('')
  const [savingCategory, setSavingCategory] = useState(false)
  const [deletingCategoryId, setDeletingCategoryId] = useState<number | null>(
    null,
  )

  const [newProjectName, setNewProjectName] = useState('')
  const [newProjectDescription, setNewProjectDescription] = useState('')
  const [newProjectStartDate, setNewProjectStartDate] = useState('')
  const [newProjectDeadline, setNewProjectDeadline] = useState('')
  const [newProjectStatus, setNewProjectStatus] =
    useState<ProjectStatus>('Not Started')

  const [editingProjectId, setEditingProjectId] = useState<number | null>(
    null,
  )
  const [editProjectName, setEditProjectName] = useState('')
  const [editProjectDescription, setEditProjectDescription] = useState('')
  const [editProjectStartDate, setEditProjectStartDate] = useState('')
  const [editProjectDeadline, setEditProjectDeadline] = useState('')
  const [editProjectStatus, setEditProjectStatus] =
    useState<ProjectStatus>('Not Started')

  const [savingProject, setSavingProject] = useState(false)
  const [deletingProjectId, setDeletingProjectId] = useState<number | null>(
    null,
  )

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [updatingTaskId, setUpdatingTaskId] = useState<number | null>(null)
  const [deletingTaskId, setDeletingTaskId] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    async function initialize() {
      try {
        const data = await fetchAppData()

        setTasks(data.tasks)
        setCategories(data.categories)
        setProjects(data.projects)

        if (data.categories.length > 0) {
          setCategoryId(String(data.categories[0].id))
        }
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load application data.',
        )
      } finally {
        setLoading(false)
      }
    }

    void initialize()
  }, [])

  useEffect(() => {
    if (currentPage === 'recycle-bin') {
      void loadRecycleBin()
    }
  }, [currentPage])

  async function loadRecycleBin() {
    setLoadingRecycleBin(true)

    try {
      const data = await fetchRecycleBinData()
      setDeletedItems(data)
      setError('')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load Recycle Bin.',
      )
    } finally {
      setLoadingRecycleBin(false)
    }
  }

  async function loadData() {
    try {
      const data = await fetchAppData()

      setTasks(data.tasks)
      setCategories(data.categories)
      setProjects(data.projects)

      if (data.categories.length > 0) {
        setCategoryId((current) =>
          data.categories.some((category) => String(category.id) === current)
            ? current
            : String(data.categories[0].id),
        )
      }

      setError('')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load application data.',
      )
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const cleanTitle = title.trim()

    if (!cleanTitle) {
      setError('Task title cannot be empty.')
      return
    }

    if (!categoryId) {
      setError('Please select a category.')
      return
    }

    const taskData: TaskData = {
      title: cleanTitle,
      description: description.trim() || null,
      deadline: deadline || null,
      status: 'Pending',
      category_id: Number(categoryId),
      project_id: projectId ? Number(projectId) : null,
    }

    setSaving(true)
    setError('')
    setSuccess('')

    try {
      const response = await fetch('/tasks/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(taskData),
      })

      if (!response.ok) {
        throw new Error(await getErrorMessage(response))
      }

      setTitle('')
      setDescription('')
      setDeadline('')
      setProjectId('')
      setSuccess('Task created successfully.')

      await loadData()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to create task.',
      )
    } finally {
      setSaving(false)
    }
  }

  async function handleStatusChange(
    taskId: number,
    newStatus: TaskStatus,
  ) {
    const currentTask = tasks.find((task) => task.id === taskId)

    if (!currentTask || currentTask.status === newStatus) {
      return
    }

    setUpdatingTaskId(taskId)
    setError('')
    setSuccess('')

    try {
      const response = await fetch(`/tasks/${taskId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: newStatus }),
      })

      if (!response.ok) {
        throw new Error(await getErrorMessage(response))
      }

      const updatedTask: Task = await response.json()

      setTasks((currentTasks) =>
        currentTasks.map((task) =>
          task.id === taskId ? updatedTask : task,
        ),
      )

      setSuccess('Task status updated successfully.')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to update task status.',
      )
    } finally {
      setUpdatingTaskId(null)
    }
  }

  function handleEdit(task: Task) {
    setTaskView('list')
    setEditingTaskId(task.id)
    setEditTitle(task.title)
    setEditDescription(task.description ?? '')
    setEditDeadline(task.deadline ?? '')
    setEditCategoryId(String(task.category_id))
    setEditProjectId(task.project_id === null ? '' : String(task.project_id))
    setError('')
    setSuccess('')
  }

  function handleCancelEdit() {
    setEditingTaskId(null)
    setEditTitle('')
    setEditDescription('')
    setEditDeadline('')
    setEditCategoryId('')
    setEditProjectId('')
  }

  async function handleSaveEdit(
    event: React.FormEvent<HTMLFormElement>,
    task: Task,
  ) {
    event.preventDefault()

    const cleanTitle = editTitle.trim()

    if (!cleanTitle) {
      setError('Task title cannot be empty.')
      return
    }

    if (!editCategoryId) {
      setError('Please select a category.')
      return
    }

    const taskData: TaskData = {
      title: cleanTitle,
      description: editDescription.trim() || null,
      deadline: editDeadline || null,
      status: task.status,
      category_id: Number(editCategoryId),
      project_id: editProjectId ? Number(editProjectId) : null,
    }

    setUpdatingTaskId(task.id)
    setError('')
    setSuccess('')

    try {
      const response = await fetch(`/tasks/${task.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(taskData),
      })

      if (!response.ok) {
        throw new Error(await getErrorMessage(response))
      }

      const updatedTask: Task = await response.json()

      setTasks((currentTasks) =>
        currentTasks.map((currentTask) =>
          currentTask.id === task.id ? updatedTask : currentTask,
        ),
      )

      handleCancelEdit()
      setSuccess('Task updated successfully.')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to update task.',
      )
    } finally {
      setUpdatingTaskId(null)
    }
  }

  async function handleRestoreTask(taskId: number) {
    setRecycleBinAction(`task-${taskId}`)
    setError('')
    setSuccess('')

    try {
      const response = await fetch(
        `/recycle-bin/tasks/${taskId}/restore`,
        { method: 'POST' },
      )

      if (!response.ok) {
        throw new Error(await getErrorMessage(response))
      }

      setSuccess('Task restored successfully.')
      await loadRecycleBin()
      await loadData()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to restore task.',
      )
    } finally {
      setRecycleBinAction(null)
    }
  }

  async function handleDelete(taskId: number) {
    const confirmed = window.confirm(
      'Are you sure you want to move this task to the Recycle Bin?',
    )

    if (!confirmed) {
      return
    }

    setDeletingTaskId(taskId)
    setError('')
    setSuccess('')

    try {
      const response = await fetch(`/tasks/${taskId}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        throw new Error(await getErrorMessage(response))
      }

      setTasks((currentTasks) =>
        currentTasks.filter((task) => task.id !== taskId),
      )

      if (editingTaskId === taskId) {
        handleCancelEdit()
      }

      setSuccess('Task moved to the Recycle Bin.')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to delete task.',
      )
    } finally {
      setDeletingTaskId(null)
    }
  }

  async function handleCreateCategory(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault()

    const cleanName = newCategoryName.trim()

    if (!cleanName) {
      setError('Category name cannot be empty.')
      return
    }

    setSavingCategory(true)
    setError('')
    setSuccess('')

    try {
      const response = await fetch('/categories/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name: cleanName }),
      })

      if (!response.ok) {
        throw new Error(await getErrorMessage(response))
      }

      const createdCategory: Category = await response.json()

      setCategories((current) => [...current, createdCategory])
      setCategoryId(String(createdCategory.id))
      setNewCategoryName('')
      setSuccess('Category created successfully.')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to create category.',
      )
    } finally {
      setSavingCategory(false)
    }
  }

  function handleEditCategory(category: Category) {
    setEditingCategoryId(category.id)
    setEditCategoryName(category.name)
    setError('')
    setSuccess('')
  }

  function handleCancelCategoryEdit() {
    setEditingCategoryId(null)
    setEditCategoryName('')
  }

  async function handleSaveCategory(
    event: React.FormEvent<HTMLFormElement>,
    categoryIdToUpdate: number,
  ) {
    event.preventDefault()

    const cleanName = editCategoryName.trim()

    if (!cleanName) {
      setError('Category name cannot be empty.')
      return
    }

    setSavingCategory(true)
    setError('')
    setSuccess('')

    try {
      const response = await fetch(
        `/categories/${categoryIdToUpdate}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ name: cleanName }),
        },
      )

      if (!response.ok) {
        throw new Error(await getErrorMessage(response))
      }

      const updatedCategory: Category = await response.json()

      setCategories((current) =>
        current.map((category) =>
          category.id === categoryIdToUpdate
            ? updatedCategory
            : category,
        ),
      )

      handleCancelCategoryEdit()
      setSuccess('Category updated successfully.')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to update category.',
      )
    } finally {
      setSavingCategory(false)
    }
  }

  async function handleDeleteCategory(category: Category) {
    if (category.is_default) {
      return
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete the category "${category.name}"?`,
    )

    if (!confirmed) {
      return
    }

    setDeletingCategoryId(category.id)
    setError('')
    setSuccess('')

    try {
      const response = await fetch(`/categories/${category.id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        throw new Error(await getErrorMessage(response))
      }

      setCategories((current) =>
        current.filter((item) => item.id !== category.id),
      )

      if (categoryId === String(category.id)) {
        const nextCategory = categories.find(
          (item) => item.id !== category.id,
        )
        setCategoryId(nextCategory ? String(nextCategory.id) : '')
      }

      if (editingTaskId !== null) {
        const editingTask = tasks.find(
          (task) => task.id === editingTaskId,
        )

        if (editingTask?.category_id === category.id) {
          handleCancelEdit()
        }
      }

      if (editingCategoryId === category.id) {
        handleCancelCategoryEdit()
      }

      setSuccess('Category deleted successfully.')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to delete category.',
      )
    } finally {
      setDeletingCategoryId(null)
    }
  }

  function handleEditProject(project: Project) {
    setEditingProjectId(project.id)
    setEditProjectName(project.name)
    setEditProjectDescription(project.description ?? '')
    setEditProjectStartDate(project.start_date ?? '')
    setEditProjectDeadline(project.deadline ?? '')
    setEditProjectStatus(project.status)
    setError('')
    setSuccess('')
  }

  function handleCancelProjectEdit() {
    setEditingProjectId(null)
    setEditProjectName('')
    setEditProjectDescription('')
    setEditProjectStartDate('')
    setEditProjectDeadline('')
    setEditProjectStatus('Not Started')
  }

  async function handlePermanentDeleteTask(taskId: number) {
    const confirmed = window.confirm(
      'This task will be permanently deleted and cannot be recovered. Continue?',
    )

    if (!confirmed) {
      return
    }

    setRecycleBinAction(`task-${taskId}`)
    setError('')
    setSuccess('')

    try {
      const response = await fetch(
        `/recycle-bin/tasks/${taskId}/permanent`,
        { method: 'DELETE' },
      )

      if (!response.ok) {
        throw new Error(await getErrorMessage(response))
      }

      setSuccess('Task permanently deleted.')
      await loadRecycleBin()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to permanently delete task.',
      )
    } finally {
      setRecycleBinAction(null)
    }
  }

  async function handleCreateProject(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault()

    const cleanName = newProjectName.trim()

    if (!cleanName) {
      setError('Project name cannot be empty.')
      return
    }

    if (
      newProjectStartDate &&
      newProjectDeadline &&
      newProjectDeadline < newProjectStartDate
    ) {
      setError('Project deadline cannot be before its start date.')
      return
    }

    const projectData: ProjectData = {
      name: cleanName,
      description: newProjectDescription.trim() || null,
      start_date: newProjectStartDate || null,
      deadline: newProjectDeadline || null,
      status: newProjectStatus,
    }

    setSavingProject(true)
    setError('')
    setSuccess('')

    try {
      const response = await fetch('/projects/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(projectData),
      })

      if (!response.ok) {
        throw new Error(await getErrorMessage(response))
      }

      const createdProject: Project = await response.json()

      setProjects((current) => [...current, createdProject])
      setNewProjectName('')
      setNewProjectDescription('')
      setNewProjectStartDate('')
      setNewProjectDeadline('')
      setNewProjectStatus('Not Started')
      setSuccess('Project created successfully.')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to create project.',
      )
    } finally {
      setSavingProject(false)
    }
  }

  async function handleSaveProject(
    event: React.FormEvent<HTMLFormElement>,
    projectIdToUpdate: number,
  ) {
    event.preventDefault()

    const cleanName = editProjectName.trim()

    if (!cleanName) {
      setError('Project name cannot be empty.')
      return
    }

    if (
      editProjectStartDate &&
      editProjectDeadline &&
      editProjectDeadline < editProjectStartDate
    ) {
      setError('Project deadline cannot be before its start date.')
      return
    }

    const projectData: ProjectData = {
      name: cleanName,
      description: editProjectDescription.trim() || null,
      start_date: editProjectStartDate || null,
      deadline: editProjectDeadline || null,
      status: editProjectStatus,
    }

    setSavingProject(true)
    setError('')
    setSuccess('')

    try {
      const response = await fetch(
        `/projects/${projectIdToUpdate}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(projectData),
        },
      )

      if (!response.ok) {
        throw new Error(await getErrorMessage(response))
      }

      const updatedProject: Project = await response.json()

      setProjects((current) =>
        current.map((project) =>
          project.id === projectIdToUpdate
            ? updatedProject
            : project,
        ),
      )

      handleCancelProjectEdit()
      setSuccess('Project updated successfully.')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to update project.',
      )
    } finally {
      setSavingProject(false)
    }
  }

  async function handleRestoreProject(projectId: number) {
    setRecycleBinAction(`project-${projectId}`)
    setError('')
    setSuccess('')

    try {
      const response = await fetch(
        `/recycle-bin/projects/${projectId}/restore`,
        { method: 'POST' },
      )

      if (!response.ok) {
        throw new Error(await getErrorMessage(response))
      }

      setSuccess('Project restored successfully.')
      await loadRecycleBin()
      await loadData()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to restore project.',
      )
    } finally {
      setRecycleBinAction(null)
    }
  }

  async function handleDeleteProject(project: Project) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${project.name}"? Its active tasks will also be moved to the Recycle Bin.`,
    )

    if (!confirmed) {
      return
    }

    setDeletingProjectId(project.id)
    setError('')
    setSuccess('')

    try {
      const response = await fetch(`/projects/${project.id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        throw new Error(await getErrorMessage(response))
      }

      setProjects((current) =>
        current.filter((item) => item.id !== project.id),
      )

      setTasks((current) =>
        current.filter((task) => task.project_id !== project.id),
      )

      if (editingProjectId === project.id) {
        handleCancelProjectEdit()
      }

      if (editingTaskId !== null) {
        const editingTask = tasks.find(
          (task) => task.id === editingTaskId,
        )

        if (editingTask?.project_id === project.id) {
          handleCancelEdit()
        }
      }

      setSuccess('Project and its active tasks moved to the Recycle Bin.')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to delete project.',
      )
    } finally {
      setDeletingProjectId(null)
    }
  }

  async function handlePermanentDeleteProject(projectId: number) {
    const confirmed = window.confirm(
      'This project will be permanently deleted and cannot be recovered. Continue?',
    )

    if (!confirmed) {
      return
    }

    setRecycleBinAction(`project-${projectId}`)
    setError('')
    setSuccess('')

    try {
      const response = await fetch(
        `/recycle-bin/projects/${projectId}/permanent`,
        { method: 'DELETE' },
      )

      if (!response.ok) {
        throw new Error(await getErrorMessage(response))
      }

      setSuccess('Project permanently deleted.')
      await loadRecycleBin()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to permanently delete project.',
      )
    } finally {
      setRecycleBinAction(null)
    }
  }

  function getCategoryName(id: number) {
    return categories.find((category) => category.id === id)?.name ?? 'Unknown'
  }

  function getProjectName(id: number | null) {
    if (id === null) {
      return null
    }

    return projects.find((project) => project.id === id)?.name ?? 'Unknown'
  }

  function getProjectProgress(projectId: number) {
    const projectTasks = tasks.filter((task) => task.project_id === projectId)
    const completedTasks = projectTasks.filter(
      (task) => task.status === 'Completed',
    ).length

    return {
      total: projectTasks.length,
      completed: completedTasks,
      percentage:
        projectTasks.length === 0
          ? 0
          : Math.round((completedTasks / projectTasks.length) * 100),
    }
  }

  function getStatusClass(status: TaskStatus) {
    return status.toLowerCase().replace(' ', '-')
  }

  function isTaskOverdue(task: Task) {
    if (!task.deadline || task.status === 'Completed') {
      return false
    }

    const dateParts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date())

    const year = dateParts.find((part) => part.type === 'year')?.value
    const month = dateParts.find((part) => part.type === 'month')?.value
    const day = dateParts.find((part) => part.type === 'day')?.value

    if (!year || !month || !day) {
      return false
    }

    const todayInIndia = `${year}-${month}-${day}`
    return task.deadline < todayInIndia
  }

  const filteredTasks = tasks.filter((task) => {
    const matchesSearch = task.title
      .toLowerCase()
      .includes(searchQuery.trim().toLowerCase())
    const matchesCategory =
      filterCategoryId === 'all' ||
      String(task.category_id) === filterCategoryId
    const matchesProject =
      filterProjectId === 'all' ||
      (filterProjectId === 'none'
        ? task.project_id === null
        : String(task.project_id) === filterProjectId)
    const matchesStatus =
      filterStatus === 'all' || task.status === filterStatus

    return matchesSearch && matchesCategory && matchesProject && matchesStatus
  })

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">T</div>
          <span>Task Manager</span>
        </div>

        <nav className="navigation">
          <div className="nav-heading">WORKSPACE</div>

          <button
            className={`nav-item ${currentPage === 'dashboard' ? 'active' : ''}`}
            type="button"
            onClick={() => setCurrentPage('dashboard')}
          >
            <span className="nav-icon">▦</span>
            Dashboard
          </button>

          <button
            className={`nav-item ${currentPage === 'tasks' ? 'active' : ''}`}
            type="button"
            onClick={() => setCurrentPage('tasks')}
          >
            <span className="nav-icon">▤</span>
            All Tasks
          </button>

          <button
            className={`nav-item ${currentPage === 'recycle-bin' ? 'active' : ''}`}
            type="button"
            onClick={() => setCurrentPage('recycle-bin')}
          >
            <span className="nav-icon">▣</span>
            Recycle Bin
          </button>

          <div className="nav-heading category-heading">PROJECTS</div>

          {projects.map((project) => (
            <div className="category-item" key={project.id}>
              <span className="category-dot" />
              <span>{project.name}</span>
            </div>
          ))}

          <div className="nav-heading category-heading">CATEGORIES</div>

          {categories.map((category) => (
            <div className="category-item" key={category.id}>
              <span className="category-dot" />
              <span>{category.name}</span>
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          Personal workspace
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <span>Workspace / {currentPage === 'dashboard' ? 'Dashboard' : currentPage === 'tasks' ? 'All Tasks' : 'Recycle Bin'}</span>
          <div className="profile">J</div>
        </header>

        <div className="content">
          {currentPage === 'tasks' ? (
            <>
              <section className="page-heading">
                <div>
                  <p className="eyebrow">YOUR WORKSPACE</p>
                  <h1>My Tasks</h1>
                  <p className="subtitle">
                    Keep track of your work and stay organized.
                  </p>
                </div>

                <div className="task-count">
                  {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'}
                </div>
              </section>

              {error && <div className="message error">{error}</div>}
              {success && <div className="message success">{success}</div>}

              <section className="task-form-card">
                <div className="section-heading">
                  <div>
                    <h2>Create a task</h2>
                    <p>Add something you need to get done.</p>
                  </div>
                </div>

                <form onSubmit={handleSubmit}>
                  <div className="form-group">
                    <label htmlFor="task-title">Task title</label>
                    <input
                      id="task-title"
                      type="text"
                      placeholder="What needs to be done?"
                      value={title}
                      maxLength={255}
                      onChange={(event) => setTitle(event.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="task-description">Description</label>
                    <textarea
                      id="task-description"
                      placeholder="Add more details (optional)"
                      value={description}
                      maxLength={5000}
                      rows={3}
                      onChange={(event) => setDescription(event.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="task-deadline">Deadline (optional)</label>
                    <input
                      id="task-deadline"
                      type="date"
                      value={deadline}
                      onChange={(event) => setDeadline(event.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="task-category">Category</label>
                    <select
                      id="task-category"
                      value={categoryId}
                      onChange={(event) => setCategoryId(event.target.value)}
                      disabled={categories.length === 0}
                    >
                      {categories.map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label htmlFor="task-project">Project (optional)</label>
                    <select
                      id="task-project"
                      value={projectId}
                      onChange={(event) => setProjectId(event.target.value)}
                    >
                      <option value="">No project</option>
                      {projects.map((project) => (
                        <option key={project.id} value={project.id}>
                          {project.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    className="primary-button"
                    type="submit"
                    disabled={saving || categories.length === 0}
                  >
                    {saving ? 'Creating...' : '+ Create task'}
                  </button>
                </form>
              </section>

              <section className="task-list-section category-management">
                <div className="section-heading">
                  <div>
                    <h2>Manage projects</h2>
                    <p>Create and manage your projects.</p>
                  </div>
                </div>

                <form
                  className="project-create-form"
                  onSubmit={(event) => void handleCreateProject(event)}
                >
                  <div className="form-group">
                    <label htmlFor="new-project-name">Project name</label>
                    <input
                      id="new-project-name"
                      type="text"
                      value={newProjectName}
                      maxLength={150}
                      placeholder="Enter project name"
                      onChange={(event) => setNewProjectName(event.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="new-project-description">Description</label>
                    <textarea
                      id="new-project-description"
                      value={newProjectDescription}
                      maxLength={2000}
                      rows={2}
                      placeholder="Project description (optional)"
                      onChange={(event) =>
                        setNewProjectDescription(event.target.value)
                      }
                    />
                  </div>

                  <div className="project-date-fields">
                    <div className="form-group">
                      <label htmlFor="new-project-start-date">Start date</label>
                      <input
                        id="new-project-start-date"
                        type="date"
                        value={newProjectStartDate}
                        onChange={(event) =>
                          setNewProjectStartDate(event.target.value)
                        }
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="new-project-deadline">Deadline</label>
                      <input
                        id="new-project-deadline"
                        type="date"
                        min={newProjectStartDate || undefined}
                        value={newProjectDeadline}
                        onChange={(event) =>
                          setNewProjectDeadline(event.target.value)
                        }
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="new-project-status">Status</label>
                    <select
                      id="new-project-status"
                      value={newProjectStatus}
                      onChange={(event) =>
                        setNewProjectStatus(event.target.value as ProjectStatus)
                      }
                    >
                      <option value="Not Started">Not Started</option>
                      <option value="Active">Active</option>
                      <option value="On Hold">On Hold</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </div>

                  <button
                    className="primary-button"
                    type="submit"
                    disabled={savingProject}
                  >
                    {savingProject ? 'Creating...' : 'Add project'}
                  </button>
                </form>

                <div className="project-management-list">
                  {projects.map((project) => (
                    <div className="managed-project" key={project.id}>
                      {editingProjectId === project.id ? (
                        <form
                          className="project-edit-form"
                          onSubmit={(event) =>
                            void handleSaveProject(event, project.id)
                          }
                        >
                          <div className="form-group">
                            <label htmlFor={`edit-project-name-${project.id}`}>
                              Project name
                            </label>
                            <input
                              id={`edit-project-name-${project.id}`}
                              type="text"
                              value={editProjectName}
                              maxLength={150}
                              onChange={(event) =>
                                setEditProjectName(event.target.value)
                              }
                              required
                            />
                          </div>

                          <div className="form-group">
                            <label
                              htmlFor={`edit-project-description-${project.id}`}
                            >
                              Description
                            </label>
                            <textarea
                              id={`edit-project-description-${project.id}`}
                              value={editProjectDescription}
                              maxLength={2000}
                              rows={2}
                              onChange={(event) =>
                                setEditProjectDescription(event.target.value)
                              }
                            />
                          </div>

                          <div className="project-date-fields">
                            <div className="form-group">
                              <label
                                htmlFor={`edit-project-start-date-${project.id}`}
                              >
                                Start date
                              </label>
                              <input
                                id={`edit-project-start-date-${project.id}`}
                                type="date"
                                value={editProjectStartDate}
                                onChange={(event) =>
                                  setEditProjectStartDate(event.target.value)
                                }
                              />
                            </div>

                            <div className="form-group">
                              <label
                                htmlFor={`edit-project-deadline-${project.id}`}
                              >
                                Deadline
                              </label>
                              <input
                                id={`edit-project-deadline-${project.id}`}
                                type="date"
                                min={editProjectStartDate || undefined}
                                value={editProjectDeadline}
                                onChange={(event) =>
                                  setEditProjectDeadline(event.target.value)
                                }
                              />
                            </div>
                          </div>

                          <div className="form-group">
                            <label htmlFor={`edit-project-status-${project.id}`}>
                              Status
                            </label>
                            <select
                              id={`edit-project-status-${project.id}`}
                              value={editProjectStatus}
                              onChange={(event) =>
                                setEditProjectStatus(
                                  event.target.value as ProjectStatus,
                                )
                              }
                            >
                              <option value="Not Started">Not Started</option>
                              <option value="Active">Active</option>
                              <option value="On Hold">On Hold</option>
                              <option value="Completed">Completed</option>
                            </select>
                          </div>

                          <div className="project-actions">
                            <button
                              className="primary-button"
                              type="submit"
                              disabled={savingProject}
                            >
                              {savingProject ? 'Saving...' : 'Save changes'}
                            </button>

                            <button
                              className="secondary-button"
                              type="button"
                              onClick={handleCancelProjectEdit}
                              disabled={savingProject}
                            >
                              Cancel
                            </button>
                          </div>
                        </form>
                      ) : (
                        <>
                          <div className="managed-project-details">
                            <div className="managed-project-name">
                              {project.name}
                              <span className="project-status-label">
                                {project.status}
                              </span>
                            </div>

                            {project.description && (
                              <p className="project-description">
                                {project.description}
                              </p>
                            )}

                            <div className="project-meta">
                              {project.start_date && (
                                <span>Start: {project.start_date}</span>
                              )}
                              {project.deadline && (
                                <span>Deadline: {project.deadline}</span>
                              )}
                            </div>

                            {(() => {
                              const progress = getProjectProgress(project.id)

                              return (
                                <div className="project-progress">
                                  <div className="project-progress-heading">
                                    <span>Progress</span>
                                    <span>
                                      {progress.completed} / {progress.total} tasks
                                      {' · '}
                                      {progress.percentage}%
                                    </span>
                                  </div>
                                  <div
                                    className="project-progress-track"
                                    role="progressbar"
                                    aria-label={`${project.name} progress`}
                                    aria-valuemin={0}
                                    aria-valuemax={100}
                                    aria-valuenow={progress.percentage}
                                  >
                                    <div
                                      className="project-progress-fill"
                                      style={{ width: `${progress.percentage}%` }}
                                    />
                                  </div>
                                </div>
                              )
                            })()}
                          </div>

                          <div className="project-actions">
                            <button
                              className="secondary-button"
                              type="button"
                              onClick={() => handleEditProject(project)}
                              disabled={
                                savingProject ||
                                deletingProjectId === project.id
                              }
                            >
                              Edit
                            </button>

                            <button
                              className="danger-button"
                              type="button"
                              onClick={() => void handleDeleteProject(project)}
                              disabled={
                                savingProject ||
                                deletingProjectId === project.id
                              }
                            >
                              {deletingProjectId === project.id
                                ? 'Deleting...'
                                : 'Delete'}
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  ))}

                  {projects.length === 0 && (
                    <div className="empty-state">
                      No projects available. Create a project to get started.
                    </div>
                  )}
                </div>
              </section>

              <section className="task-list-section category-management">
                <div className="section-heading">
                  <div>
                    <h2>Manage categories</h2>
                    <p>Create, rename and manage your task categories.</p>
                  </div>
                </div>

                <form
                  className="category-create-form"
                  onSubmit={(event) => void handleCreateCategory(event)}
                >
                  <div className="form-group">
                    <label htmlFor="new-category-name">New category name</label>
                    <input
                      id="new-category-name"
                      type="text"
                      value={newCategoryName}
                      maxLength={50}
                      placeholder="Enter category name"
                      onChange={(event) => setNewCategoryName(event.target.value)}
                      required
                    />
                  </div>

                  <button
                    className="primary-button"
                    type="submit"
                    disabled={savingCategory}
                  >
                    {savingCategory ? 'Creating...' : 'Add category'}
                  </button>
                </form>

                <div className="category-management-list">
                  {categories.map((category) => (
                    <div className="managed-category" key={category.id}>
                      {editingCategoryId === category.id ? (
                        <form
                          className="category-edit-form"
                          onSubmit={(event) =>
                            void handleSaveCategory(event, category.id)
                          }
                        >
                          <input
                            type="text"
                            aria-label={`Rename ${category.name}`}
                            value={editCategoryName}
                            maxLength={50}
                            onChange={(event) =>
                              setEditCategoryName(event.target.value)
                            }
                            required
                          />

                          <button
                            className="primary-button"
                            type="submit"
                            disabled={savingCategory}
                          >
                            Save
                          </button>

                          <button
                            className="secondary-button"
                            type="button"
                            onClick={handleCancelCategoryEdit}
                            disabled={savingCategory}
                          >
                            Cancel
                          </button>
                        </form>
                      ) : (
                        <>
                          <div className="managed-category-name">
                            <span className="category-dot" />
                            <span>{category.name}</span>
                            {category.is_default && (
                              <span className="default-label">Default</span>
                            )}
                          </div>

                          <div className="category-actions">
                            <button
                              className="secondary-button"
                              type="button"
                              onClick={() => handleEditCategory(category)}
                              disabled={
                                savingCategory ||
                                deletingCategoryId === category.id
                              }
                            >
                              Rename
                            </button>

                            {!category.is_default && (
                              <button
                                className="danger-button"
                                type="button"
                                onClick={() => void handleDeleteCategory(category)}
                                disabled={
                                  savingCategory ||
                                  deletingCategoryId === category.id
                                }
                              >
                                {deletingCategoryId === category.id
                                  ? 'Deleting...'
                                  : 'Delete'}
                              </button>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  ))}

                  {categories.length === 0 && (
                    <div className="empty-state">
                      No categories available. Create a category to get started.
                    </div>
                  )}
                </div>
              </section>

              <section className="task-list-section">
                <div className="task-view-heading">
                  <div className="section-heading">
                    <div>
                      <h2>All tasks</h2>
                      <p>Your current tasks.</p>
                    </div>
                  </div>
                  <div className="view-switch" role="group" aria-label="Task view">
                    <button
                      className={taskView === 'list' ? 'view-button active' : 'view-button'}
                      type="button"
                      aria-pressed={taskView === 'list'}
                      onClick={() => setTaskView('list')}
                    >
                      List
                    </button>
                    <button
                      className={taskView === 'kanban' ? 'view-button active' : 'view-button'}
                      type="button"
                      aria-pressed={taskView === 'kanban'}
                      onClick={() => setTaskView('kanban')}
                    >
                      Kanban
                    </button>
                  </div>
                </div>

                <div className="task-filters">
                  <div className="task-search">
                    <label htmlFor="task-search">Search tasks</label>
                    <input
                      id="task-search"
                      type="search"
                      placeholder="Search by task title"
                      value={searchQuery}
                      onChange={(event) => setSearchQuery(event.target.value)}
                    />
                  </div>

                  <div className="task-filter">
                    <label htmlFor="filter-category">Category</label>
                    <select
                      id="filter-category"
                      value={filterCategoryId}
                      onChange={(event) => setFilterCategoryId(event.target.value)}
                    >
                      <option value="all">All categories</option>
                      {categories.map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="task-filter">
                    <label htmlFor="filter-project">Project</label>
                    <select
                      id="filter-project"
                      value={filterProjectId}
                      onChange={(event) => setFilterProjectId(event.target.value)}
                    >
                      <option value="all">All projects</option>
                      <option value="none">No project</option>
                      {projects.map((project) => (
                        <option key={project.id} value={project.id}>
                          {project.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="task-filter">
                    <label htmlFor="filter-status">Status</label>
                    <select
                      id="filter-status"
                      value={filterStatus}
                      onChange={(event) =>
                        setFilterStatus(event.target.value as 'all' | TaskStatus)
                      }
                    >
                      <option value="all">All statuses</option>
                      <option value="Pending">Pending</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </div>

                  <button
                    className="secondary-button clear-filters-button"
                    type="button"
                    onClick={() => {
                      setSearchQuery('')
                      setFilterCategoryId('all')
                      setFilterProjectId('all')
                      setFilterStatus('all')
                    }}
                  >
                    Clear filters
                  </button>
                </div>

                {loading ? (
                  <div className="empty-state">Loading tasks...</div>
                ) : tasks.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-icon">✓</div>
                    <h3>No tasks yet</h3>
                    <p>Create your first task using the form above.</p>
                  </div>
                ) : filteredTasks.length === 0 ? (
                  <div className="empty-state">
                    <h3>No matching tasks</h3>
                    <p>Change your search or filters and try again.</p>
                  </div>
                ) : taskView === 'list' ? (
                  <div className="task-list">
                    {filteredTasks.map((task) => (
                      <article className="task-card" key={task.id}>
                        {editingTaskId === task.id ? (
                          <form
                            onSubmit={(event) => void handleSaveEdit(event, task)}
                          >
                            <div className="form-group">
                              <label htmlFor={`edit-title-${task.id}`}>
                                Task title
                              </label>
                              <input
                                id={`edit-title-${task.id}`}
                                type="text"
                                value={editTitle}
                                maxLength={255}
                                onChange={(event) =>
                                  setEditTitle(event.target.value)
                                }
                                required
                              />
                            </div>

                            <div className="form-group">
                              <label htmlFor={`edit-description-${task.id}`}>
                                Description
                              </label>
                              <textarea
                                id={`edit-description-${task.id}`}
                                value={editDescription}
                                maxLength={5000}
                                rows={3}
                                onChange={(event) =>
                                  setEditDescription(event.target.value)
                                }
                              />
                            </div>

                            <div className="form-group">
                              <label htmlFor={`edit-deadline-${task.id}`}>
                                Deadline (optional)
                              </label>
                              <input
                                id={`edit-deadline-${task.id}`}
                                type="date"
                                value={editDeadline}
                                onChange={(event) =>
                                  setEditDeadline(event.target.value)
                                }
                              />
                            </div>

                            <div className="form-group">
                              <label htmlFor={`edit-category-${task.id}`}>
                                Category
                              </label>
                              <select
                                id={`edit-category-${task.id}`}
                                value={editCategoryId}
                                onChange={(event) =>
                                  setEditCategoryId(event.target.value)
                                }
                                disabled={categories.length === 0}
                              >
                                {categories.map((category) => (
                                  <option key={category.id} value={category.id}>
                                    {category.name}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div className="form-group">
                              <label htmlFor={`edit-project-${task.id}`}>
                                Project (optional)
                              </label>
                              <select
                                id={`edit-project-${task.id}`}
                                value={editProjectId}
                                onChange={(event) =>
                                  setEditProjectId(event.target.value)
                                }
                              >
                                <option value="">No project</option>
                                {projects.map((project) => (
                                  <option key={project.id} value={project.id}>
                                    {project.name}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <button
                              className="primary-button"
                              type="submit"
                              disabled={updatingTaskId === task.id}
                            >
                              {updatingTaskId === task.id
                                ? 'Saving...'
                                : 'Save changes'}
                            </button>

                            <button
                              className="secondary-button"
                              type="button"
                              onClick={handleCancelEdit}
                              disabled={updatingTaskId === task.id}
                            >
                              Cancel
                            </button>
                          </form>
                        ) : (
                          <div className="task-main">
                            <div className="task-title-row">
                              <h3>{task.title}</h3>

                              <select
                                className={`status ${getStatusClass(task.status)}`}
                                aria-label={`Status for ${task.title}`}
                                value={task.status}
                                disabled={
                                  updatingTaskId === task.id ||
                                  deletingTaskId === task.id
                                }
                                onChange={(event) =>
                                  void handleStatusChange(
                                    task.id,
                                    event.target.value as TaskStatus,
                                  )
                                }
                              >
                                <option value="Pending">Pending</option>
                                <option value="In Progress">In Progress</option>
                                <option value="Completed">Completed</option>
                              </select>
                            </div>

                            {task.description && (
                              <p className="task-description">
                                {task.description}
                              </p>
                            )}

                            <div className="task-meta">
                              <span className="task-category">
                                <span className="category-dot" />
                                {getCategoryName(task.category_id)}
                              </span>

                              {getProjectName(task.project_id) && (
                                <span className="task-project">
                                  Project: {getProjectName(task.project_id)}
                                </span>
                              )}

                              {task.deadline && (
                                <span>
                                  Deadline: {task.deadline}
                                  {isTaskOverdue(task) && (
                                    <span
                                      style={{
                                        color: '#b91c1c',
                                        backgroundColor: '#fee2e2',
                                        borderRadius: '999px',
                                        padding: '2px 8px',
                                        marginLeft: '8px',
                                        fontWeight: 600,
                                      }}
                                    >
                                      Overdue
                                    </span>
                                  )}
                                </span>
                              )}
                            </div>

                            <div className="task-actions">
                              <button
                                className="secondary-button"
                                type="button"
                                onClick={() => handleEdit(task)}
                                disabled={
                                  updatingTaskId === task.id ||
                                  deletingTaskId === task.id
                                }
                              >
                                Edit
                              </button>

                              <button
                                className="danger-button"
                                type="button"
                                onClick={() => void handleDelete(task.id)}
                                disabled={
                                  updatingTaskId === task.id ||
                                  deletingTaskId === task.id
                                }
                              >
                                {deletingTaskId === task.id
                                  ? 'Deleting...'
                                  : 'Delete'}
                              </button>
                            </div>
                          </div>
                        )}
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="kanban-board">
                    {(['Pending', 'In Progress', 'Completed'] as TaskStatus[]).map(
                      (status) => {
                        const columnTasks = filteredTasks.filter(
                          (task) => task.status === status,
                        )

                        return (
                          <section className="kanban-column" key={status}>
                            <div className="kanban-column-heading">
                              <h3>{status}</h3>
                              <span>{columnTasks.length}</span>
                            </div>
                            <div className="kanban-column-tasks">
                              {columnTasks.length === 0 ? (
                                <p className="kanban-empty">No tasks</p>
                              ) : (
                                columnTasks.map((task) => (
                                  <article className="kanban-task" key={task.id}>
                                    <h4>{task.title}</h4>
                                    {task.description && (
                                      <p>{task.description}</p>
                                    )}
                                    <div className="kanban-task-meta">
                                      <span>{getCategoryName(task.category_id)}</span>
                                      {getProjectName(task.project_id) && (
                                        <span>{getProjectName(task.project_id)}</span>
                                      )}
                                      {task.deadline && (
                                        <span>
                                          Deadline: {task.deadline}
                                          {isTaskOverdue(task) && (
                                            <span
                                              style={{
                                                color: '#b91c1c',
                                                backgroundColor: '#fee2e2',
                                                borderRadius: '999px',
                                                padding: '2px 8px',
                                                marginLeft: '8px',
                                                fontWeight: 600,
                                              }}
                                            >
                                              Overdue
                                            </span>
                                          )}
                                        </span>
                                      )}
                                    </div>
                                    <label className="kanban-status-label">
                                      Status
                                      <select
                                        className={`status ${getStatusClass(task.status)}`}
                                        aria-label={`Status for ${task.title}`}
                                        value={task.status}
                                        disabled={
                                          updatingTaskId === task.id ||
                                          deletingTaskId === task.id
                                        }
                                        onChange={(event) =>
                                          void handleStatusChange(
                                            task.id,
                                            event.target.value as TaskStatus,
                                          )
                                        }
                                      >
                                        <option value="Pending">Pending</option>
                                        <option value="In Progress">In Progress</option>
                                        <option value="Completed">Completed</option>
                                      </select>
                                    </label>
                                    <div className="task-actions">
                                      <button
                                        className="secondary-button"
                                        type="button"
                                        onClick={() => handleEdit(task)}
                                        disabled={
                                          updatingTaskId === task.id ||
                                          deletingTaskId === task.id
                                        }
                                      >
                                        Edit
                                      </button>
                                      <button
                                        className="danger-button"
                                        type="button"
                                        onClick={() => void handleDelete(task.id)}
                                        disabled={
                                          updatingTaskId === task.id ||
                                          deletingTaskId === task.id
                                        }
                                      >
                                        {deletingTaskId === task.id ? 'Deleting...' : 'Delete'}
                                      </button>
                                    </div>
                                  </article>
                                ))
                              )}
                            </div>
                          </section>
                        )
                      },
                    )}
                  </div>
                )}
              </section>
            </>
          ) : currentPage === 'recycle-bin' ? (
            <>
              <section className="page-heading">
                <div>
                  <p className="eyebrow">YOUR WORKSPACE</p>
                  <h1>Recycle Bin</h1>
                  <p className="subtitle">
                    View and manage deleted tasks and projects.
                  </p>
                </div>
                <div className="task-count">
                  {deletedItems.tasks.length + deletedItems.projects.length}{' '}
                  deleted items
                </div>
              </section>

              {error && <div className="message error">{error}</div>}
              {success && <div className="message success">{success}</div>}

              {loadingRecycleBin ? (
                <div className="empty-state">Loading Recycle Bin...</div>
              ) : (
                <>
                  <section className="task-list-section">
                    <div className="section-heading">
                      <div>
                        <h2>Deleted tasks</h2>
                        <p>Restore tasks or permanently delete them.</p>
                      </div>
                    </div>
                    {deletedItems.tasks.length === 0 ? (
                      <div className="empty-state">No deleted tasks.</div>
                    ) : (
                      <div className="task-list">
                        {deletedItems.tasks.map((task) => (
                          <article className="task-card" key={task.id}>
                            <div className="task-main">
                              <div className="task-title-row">
                                <h3>{task.title}</h3>
                                <span className={`status ${getStatusClass(task.status)}`}>
                                  {task.status}
                                </span>
                              </div>
                              {task.description && (
                                <p className="task-description">{task.description}</p>
                              )}
                              <div className="task-meta">
                                <span>
                                  Deleted:{' '}
                                  {task.deleted_at
                                    ? new Date(task.deleted_at).toLocaleString(
                                      'en-IN',
                                      { timeZone: 'Asia/Kolkata' },
                                    )
                                    : 'Unknown'}
                                </span>
                              </div>
                            </div>
                            <div className="task-actions">
                              <button
                                className="secondary-button"
                                type="button"
                                onClick={() => void handleRestoreTask(task.id)}
                                disabled={recycleBinAction === `task-${task.id}`}
                              >
                                {recycleBinAction === `task-${task.id}`
                                  ? 'Working...'
                                  : 'Restore'}
                              </button>
                              <button
                                className="danger-button"
                                type="button"
                                onClick={() => void handlePermanentDeleteTask(task.id)}
                                disabled={recycleBinAction === `task-${task.id}`}
                              >
                                Permanently Delete
                              </button>
                            </div>
                          </article>
                        ))}
                      </div>
                    )}
                  </section>

                  <section className="task-list-section">
                    <div className="section-heading">
                      <div>
                        <h2>Deleted projects</h2>
                        <p>Restore projects or permanently delete them.</p>
                      </div>
                    </div>
                    {deletedItems.projects.length === 0 ? (
                      <div className="empty-state">No deleted projects.</div>
                    ) : (
                      <div className="task-list">
                        {deletedItems.projects.map((project) => (
                          <article className="task-card" key={project.id}>
                            <div className="task-main">
                              <div className="task-title-row">
                                <h3>{project.name}</h3>
                                <span className="project-status-label">
                                  {project.status}
                                </span>
                              </div>
                              {project.description && (
                                <p className="task-description">
                                  {project.description}
                                </p>
                              )}
                              <div className="task-meta">
                                <span>
                                  Deleted:{' '}
                                  {project.deleted_at
                                    ? new Date(project.deleted_at).toLocaleString(
                                      'en-IN',
                                      { timeZone: 'Asia/Kolkata' },
                                    )
                                    : 'Unknown'}
                                </span>
                              </div>
                            </div>
                            <div className="task-actions">
                              <button
                                className="secondary-button"
                                type="button"
                                onClick={() => void handleRestoreProject(project.id)}
                                disabled={
                                  recycleBinAction === `project-${project.id}`
                                }
                              >
                                {recycleBinAction === `project-${project.id}`
                                  ? 'Working...'
                                  : 'Restore'}
                              </button>
                              <button
                                className="danger-button"
                                type="button"
                                onClick={() =>
                                  void handlePermanentDeleteProject(project.id)
                                }
                                disabled={
                                  recycleBinAction === `project-${project.id}`
                                }
                              >
                                Permanently Delete
                              </button>
                            </div>
                          </article>
                        ))}
                      </div>
                    )}
                  </section>
                </>
              )}
            </>
          ) : (
            <>
              <section className="page-heading">
                <div>
                  <p className="eyebrow">YOUR WORKSPACE</p>
                  <h1>Dashboard</h1>
                  <p className="subtitle">Overview of your tasks and projects.</p>
                </div>
              </section>

              {error && <div className="message error">{error}</div>}
              {success && <div className="message success">{success}</div>}

              <section className="dashboard-stats">
                <article className="dashboard-stat-card">
                  <p>Total tasks</p>
                  <strong>{tasks.length}</strong>
                </article>
                <article className="dashboard-stat-card">
                  <p>Pending</p>
                  <strong>{tasks.filter((task) => task.status === 'Pending').length}</strong>
                </article>
                <article className="dashboard-stat-card">
                  <p>In Progress</p>
                  <strong>{tasks.filter((task) => task.status === 'In Progress').length}</strong>
                </article>
                <article className="dashboard-stat-card">
                  <p>Completed</p>
                  <strong>{tasks.filter((task) => task.status === 'Completed').length}</strong>
                </article>
              </section>

              <section className="task-list-section dashboard-completion">
                <div className="section-heading">
                  <h2>Completion rate</h2>
                  <p>Percentage of tasks marked as completed.</p>
                </div>
                <div className="dashboard-completion-value">
                  {tasks.length === 0
                    ? 0
                    : Math.round(
                      (tasks.filter((task) => task.status === 'Completed').length /
                        tasks.length) *
                      100,
                    )}%
                </div>
                <div
                  className="project-progress-track dashboard-progress-track"
                  role="progressbar"
                  aria-label="Task completion rate"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={
                    tasks.length === 0
                      ? 0
                      : Math.round(
                        (tasks.filter((task) => task.status === 'Completed').length /
                          tasks.length) *
                        100,
                      )
                  }
                >
                  <div
                    className="project-progress-fill"
                    style={{
                      width: `${tasks.length === 0
                        ? 0
                        : Math.round(
                          (tasks.filter((task) => task.status === 'Completed').length /
                            tasks.length) *
                          100,
                        )
                        }%`,
                    }}
                  />
                </div>
              </section>

              <section className="task-list-section dashboard-section">
                <div className="section-heading">
                  <h2>Recent tasks</h2>
                  <p>Your five most recently created tasks.</p>
                </div>
                {loading ? (
                  <div className="empty-state">Loading tasks...</div>
                ) : tasks.length === 0 ? (
                  <div className="empty-state">No tasks available yet.</div>
                ) : (
                  <div className="task-list">
                    {[...tasks]
                      .sort(
                        (first, second) =>
                          new Date(second.created_at).getTime() -
                          new Date(first.created_at).getTime(),
                      )
                      .slice(0, 5)
                      .map((task) => (
                        <article className="task-card" key={task.id}>
                          <div className="task-title-row">
                            <h3>{task.title}</h3>
                            <span className={`status ${getStatusClass(task.status)}`}>
                              {task.status}
                            </span>
                          </div>
                          <div className="task-meta">
                            <span className="task-category">
                              <span className="category-dot" />
                              {getCategoryName(task.category_id)}
                            </span>
                            {getProjectName(task.project_id) && (
                              <span className="task-project">
                                Project: {getProjectName(task.project_id)}
                              </span>
                            )}
                            {task.deadline && (
                              <span>
                                Deadline: {task.deadline}
                                {isTaskOverdue(task) && (
                                  <span
                                    style={{
                                      color: '#b91c1c',
                                      backgroundColor: '#fee2e2',
                                      borderRadius: '999px',
                                      padding: '2px 8px',
                                      marginLeft: '8px',
                                      fontWeight: 600,
                                    }}
                                  >
                                    Overdue
                                  </span>
                                )}
                              </span>
                            )}
                          </div>
                        </article>
                      ))}
                  </div>
                )}
              </section>

              <section className="task-list-section dashboard-section">
                <div className="section-heading">
                  <h2>Project overview</h2>
                  <p>Progress across your active projects.</p>
                </div>
                {projects.length === 0 ? (
                  <div className="empty-state">No projects available yet.</div>
                ) : (
                  <div className="dashboard-project-list">
                    {projects.map((project) => {
                      const progress = getProjectProgress(project.id)
                      return (
                        <article className="dashboard-project" key={project.id}>
                          <div className="dashboard-project-heading">
                            <h3>{project.name}</h3>
                            <span className="project-status-label">{project.status}</span>
                          </div>
                          <div className="project-progress-heading">
                            <span>Progress</span>
                            <span>
                              {progress.completed} / {progress.total} tasks · {progress.percentage}%
                            </span>
                          </div>
                          <div
                            className="project-progress-track"
                            role="progressbar"
                            aria-label={`${project.name} progress`}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={progress.percentage}
                          >
                            <div
                              className="project-progress-fill"
                              style={{ width: `${progress.percentage}%` }}
                            />
                          </div>
                        </article>
                      )
                    })}
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </main>
    </div>
  )
}

export default App
