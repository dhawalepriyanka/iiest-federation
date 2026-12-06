const express = require('express');
const {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
} = require('../controllers/taskController');
const { validateObjectId, validateTaskPayload } = require('../middleware/validateTask');
const { requireDatabaseConnection } = require('../middleware/errorHandler');

const router = express.Router();

router.use(requireDatabaseConnection);

router.get('/', getTasks);
router.get('/:id', validateObjectId, getTaskById);
router.post('/', validateTaskPayload, createTask);
router.put('/:id', validateObjectId, validateTaskPayload, updateTask);
router.delete('/:id', validateObjectId, deleteTask);

module.exports = router;
