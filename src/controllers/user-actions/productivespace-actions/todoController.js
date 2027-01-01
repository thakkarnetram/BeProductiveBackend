const ToDo = require("../../../models/Todos");
const asyncErrorHandler = require("../../../utils/error-handlers/AsyncErrorHandler");
const NodeCache = require("node-cache");
const {getMessageSource} = require("../../../utils/message-source/messageSource");
const todoCache = new NodeCache({
    stdTTL: 3600,
    checkperiod: 1600
});


//  TODOS SECTION
exports.getTodaysTodos = asyncErrorHandler(async (req,res,next) => {
    const userEmail = req.user.email;
    const startOfDay = new Date();
    startOfDay.setHours(0,0,0,0)
    const endOfDay = new Date();
    endOfDay.setHours(23,59,59,999)
    try {
        const todos = await ToDo.find({
            email: userEmail,
            remindAt: {
                $ne: null,
                $gte : startOfDay,
                $lte : endOfDay
            },
            todoStatus: {$ne:'Completed'}
        }).sort({priorityRank : 1,remindAt:1})
        if(todos.length === 0 ) {
            return res.status(404).json({message:"No tasks for today",todos:[]})
        }
        return res.status(200).json(todos.map(t => t.toJSON()))
    } catch (err) {
        return res.status(500).json({message: err})
    }
})

exports.getTodos = asyncErrorHandler(async (req, res, next) => {
    const userEmail = req.user.email;
    try {
        const cacheKey = `todos:${userEmail}`;
        if (todoCache.has(cacheKey)) {
            return res.status(200).json(
                JSON.parse(todoCache.get(cacheKey))
            );
        }
        let todos = await ToDo.find({ email: userEmail }).sort({priorityRank:1,remindAt:1});
        todos = todos.map(todo => todo.toJSON());
        todoCache.set(cacheKey, JSON.stringify(todos));
        return res.status(200).json(todos);
    } catch (err) {
        console.error('Error in getTodos', err);
        return res.status(500).json({message: err})
    }
});

exports.getRecentTodos = asyncErrorHandler(async (req, res, next) => {
    const userEmail = req.user.email;
    try {
        let todos;
        todos = await ToDo.find({email: userEmail})
            .sort({priorityRank:1,remindAt:1})
            .limit(2);
        if (!todos) {
            return res.status(404).json({message: "No Todos Found"});
        }
        if (todoCache.has(`recentTodos:${userEmail}`)) {
            todos = JSON.parse(todoCache.get(`recentTodos:${userEmail}`));
        } else {
            todoCache.set(`recentTodos:${userEmail}`, JSON.stringify(todos));
        }
        return res.status(200).json(todos);
    } catch (err) {
        console.error('Error in server', err);
        return res.status(500).json({message: err})
    }
});

exports.addTodos = asyncErrorHandler(async (req, res, next) => {
    const {todoTitle, todoDescription, remindAt, todoPriority, todoStatus, messageRef} = req.body;
    const email = req.user.email;
    const userId = req.user._id;
    if (!todoTitle) {
        return res.status(403).send({message: "Title cant be empty"});
    }
    // only when saving a chat message as a to-do
    const source = messageRef ? await getMessageSource(messageRef, userId) : undefined;
    const newTodo = new ToDo({
        todoTitle,
        todoDescription,
        remindAt,
        todoPriority,
        todoStatus,
        email,
        userId,
        source
    });
    todoCache.del(`todos:${email}`);
    todoCache.del(`recentTodos:${email}`);
    newTodo
        .save()
        .then(() =>
            res.status(201).json({message: `Todo added for ${email}`, newTodo})
        );
});

exports.updateTodos = asyncErrorHandler(async (req, res, next) => {
    const _id = req.params._id;
    const email = req.user.email;
    // Check if the note with the given _id and email exists
    const todo = await ToDo.findOne({_id, email});
    if (!todo) {
        // If the note does not exist or the email doesn't match, return Unauthorized
        return res.status(401).json({message: "Unauthorized to update this"});
    }
    if(req.body.todoTitle !== undefined) {
        todo.todoTitle = req.body.todoTitle;
    }
    if(req.body.todoDescription !== undefined) {
        todo.todoDescription = req.body.todoDescription;
    }
    if(req.body.todoPriority !== undefined) {
        todo.todoPriority = req.body.todoPriority;
    }
    if(req.body.todoStatus !== undefined) {
        todo.todoStatus = req.body.todoStatus;
    }
    if(req.body.remindAt !== undefined) {
        todo.remindAt = req.body.remindAt;
        todo.notificationId = null;
    }
    if(req.body.repeatFrequency !== undefined) {
        todo.repeatFrequency = req.body.repeatFrequency;
    }
    if(req.body.timezone !== undefined) {
        todo.timezone = req.body.timezone;
    }
    if(req.body.reviewed !== undefined && todo.source?.channelRef) {
        todo.source.reviewed = req.body.reviewed === true;
    }
    await todo.save();
    todoCache.del(`todos:${email}`);
    todoCache.del(`recentTodos:${email}`);
    return res.status(200).json({message: `Todo updated for ${email}`, todo});
});

exports.deleteTodos = asyncErrorHandler(async (req, res, next) => {
    const _id = req.params._id;
    const email = req.user.email;
    // check if note with id and email exists
    const todo = await ToDo.findOne({_id, email});
    if (!todo) {
        return res
            .status(404)
            .json({message: "No todo found with this Id and Email"});
    }
    // if note exists and email matches delete it
    const deletedTodo = await ToDo.findByIdAndDelete(_id);
    todoCache.del(`todos:${email}`);
    todoCache.del(`recentTodos:${email}`);
    return res
        .status(200)
        .json({message: `Todo deleted for ${email}`, deletedTodo});
});
