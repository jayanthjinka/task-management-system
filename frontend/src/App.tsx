
import { useEffect, useState } from 'react'
import './App.css'

type TaskStatus = 'Pending' | 'In Progress' | 'Completed'

type Category = {
  id: number
  name: string
  is_default: boolean
  created_at: string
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

type AppData = {
  tasks: Task[]
  categories: Category[]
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
  const [tasksResponse, categoriesResponse] = await Promise.all([
    fetch('/tasks/'),
    fetch('/categories/'),
  ])

  if (!tasksResponse.ok) {
    throw new Error(await getErrorMessage(tasksResponse))
  }

  if (!categoriesResponse.ok) {
    throw new Error(await getErrorMessage(categoriesResponse))
  }

  const tasks: Task[] = await tasksResponse.json()
  const categories: Category[] = await categoriesResponse.json()

  return { tasks, categories }
}

function App() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [categories, setCategories] = useState<Category[]>([])

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [categoryId, setCategoryId] = useState('1')

  const [editingTaskId, setEditingTaskId] = useState<number | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [editCategoryId, setEditCategoryId] = useState('')

  const [newCategoryName, setNewCategoryName] = useState('')
  const [editingCategoryId, setEditingCategoryId] = useState<number | null>(null)
  const [editCategoryName, setEditCategoryName] = useState('')
  const [savingCategory, setSavingCategory] = useState(false)
  const [deletingCategoryId, setDeletingCategoryId] = useState<number | null>(null)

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

  async function loadData() {
    try {
      const data = await fetchAppData()

      setTasks(data.tasks)
      setCategories(data.categories)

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
      deadline: null,
      status: 'Pending',
      category_id: Number(categoryId),
      project_id: null,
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
    setEditingTaskId(task.id)
    setEditTitle(task.title)
    setEditDescription(task.description ?? '')
    setEditCategoryId(String(task.category_id))
    setError('')
    setSuccess('')
  }

  function handleCancelEdit() {
    setEditingTaskId(null)
    setEditTitle('')
    setEditDescription('')
    setEditCategoryId('')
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
      deadline: task.deadline,
      status: task.status,
      category_id: Number(editCategoryId),
      project_id: task.project_id,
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

  function getCategoryName(id: number) {
    return categories.find((category) => category.id === id)?.name ?? 'Unknown'
  }

  function getStatusClass(status: TaskStatus) {
    return status.toLowerCase().replace(' ', '-')
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">T</div>
          <span>Task Manager</span>
        </div>

        <nav className="navigation">
          <div className="nav-heading">WORKSPACE</div>

          <button className="nav-item active" type="button">
            <span className="nav-icon">▤</span>
            All Tasks
          </button>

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
          <span>Workspace / All Tasks</span>
          <div className="profile">J</div>
        </header>

        <div className="content">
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
            <div className="section-heading">
              <div>
                <h2>All tasks</h2>
                <p>Your current tasks.</p>
              </div>
            </div>

            {loading ? (
              <div className="empty-state">Loading tasks...</div>
            ) : tasks.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">✓</div>
                <h3>No tasks yet</h3>
                <p>Create your first task using the form above.</p>
              </div>
            ) : (
              <div className="task-list">
                {tasks.map((task) => (
                  <article className="task-card" key={task.id}>
                    {editingTaskId === task.id ? (
                      <form onSubmit={(event) => void handleSaveEdit(event, task)}>
                        <div className="form-group">
                          <label htmlFor={`edit-title-${task.id}`}>
                            Task title
                          </label>
                          <input
                            id={`edit-title-${task.id}`}
                            type="text"
                            value={editTitle}
                            maxLength={255}
                            onChange={(event) => setEditTitle(event.target.value)}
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

                          {task.deadline && (
                            <span>
                              Deadline: {task.deadline}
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
            )}
          </section>
        </div>
      </main>
    </div>
  )
}

export default App
