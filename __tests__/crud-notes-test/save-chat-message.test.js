const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../../app');
const authController = require('../../src/controllers/user-auth/authController');
const User = require('../../src/models/User');
const Channel = require('../../src/models/Channel');
const Message = require('../../src/models/Message');
const Note = require('../../src/models/Notes');
const Todo = require('../../src/models/Todos');

const MEMBER = "firstUser123@gmail.com";
const OUTSIDER = "SecondUser@gmail.com";
const headersFor = email => ({Authorization: `Bearer ${authController.signToken(email)}`});

// Saving a chat message as a note / to-do
describe('Save a chat message', () => {
    let channel, message;

    beforeAll(async () => {
        const member = await User.findOne({email: MEMBER});
        channel = await Channel.create({
            channelName: "design",
            workspace: {_id: new mongoose.Types.ObjectId().toString(), workspaceName: "Studio"},
            admin: "someone-else",
            members: [member._id],
        });
        message = await Message.create({
            text: "I need this UI asap",
            sentBy: "Priya",
            channel: channel._id.toString(),
        });
    });

    afterAll(async () => {
        await Note.deleteMany({"source.channelRef": channel._id.toString()});
        await Todo.deleteMany({"source.channelRef": channel._id.toString()});
        await Message.deleteOne({_id: message._id});
        await Channel.deleteOne({_id: channel._id});
    });

    const expectedSource = () => ({
        messageRef: message._id.toString(),
        sentBy: "Priya",
        channelRef: channel._id.toString(),
        channelName: "design",
        workspaceRef: channel.workspace._id,
        workspaceName: "Studio",
    });

    test("To-do keeps the message, channel and workspace it came from", async () => {
        const res = await request(app).post("/user/api/v1/todos/add").set(headersFor(MEMBER))
            .send({todoTitle: message.text, messageRef: message._id});
        expect(res.status).toBe(201);
        expect(res.body.newTodo.todoTitle).toBe("I need this UI asap");
        expect(res.body.newTodo.source).toEqual(expectedSource());
    });

    test("Note keeps the message, channel and workspace it came from", async () => {
        const res = await request(app).post("/user/api/v1/notes/add").set(headersFor(MEMBER))
            .send({title: "From Priya", description: message.text, messageRef: message._id});
        expect(res.status).toBe(201);
        expect(res.body.newNote.source).toEqual(expectedSource());
    });

    test("Editing a saved to-do keeps its source", async () => {
        const added = await request(app).post("/user/api/v1/todos/add").set(headersFor(MEMBER))
            .send({todoTitle: message.text, messageRef: message._id});
        const res = await request(app).put(`/user/api/v1/todos/update/${added.body.newTodo._id}`)
            .set(headersFor(MEMBER)).send({todoPriority: "High"});
        expect(res.status).toBe(200);
        expect(res.body.todo.todoPriority).toBe("High");
        expect(res.body.todo.source).toEqual(expectedSource());
    });

    test("A saved to-do and note can be marked as reviewed", async () => {
        for (const [path, body, addedKey, key] of [
            ["todos", {todoTitle: message.text}, "newTodo", "todo"],
            ["notes", {title: "From Priya", description: message.text}, "newNote", "note"],
        ]) {
            const added = await request(app).post(`/user/api/v1/${path}/add`).set(headersFor(MEMBER))
                .send({...body, messageRef: message._id});
            const res = await request(app).put(`/user/api/v1/${path}/update/${added.body[addedKey]._id}`)
                .set(headersFor(MEMBER)).send({reviewed: true});
            expect(res.status).toBe(200);
            expect(res.body[key].source).toEqual({...expectedSource(), reviewed: true});
        }
    });

    test("A normal to-do ignores the reviewed mark", async () => {
        const added = await request(app).post("/user/api/v1/todos/add").set(headersFor(MEMBER))
            .send({todoTitle: "Plain to-do"});
        const _id = added.body.newTodo._id;
        const res = await request(app).put(`/user/api/v1/todos/update/${_id}`).set(headersFor(MEMBER))
            .send({reviewed: true});
        expect(res.status).toBe(200);
        expect(res.body.todo.source).toBeUndefined();
        await Todo.deleteOne({_id});
    });

    test("403 when the user is not in the channel", async () => {
        for (const [path, body] of [
            ["/user/api/v1/todos/add", {todoTitle: "x"}],
            ["/user/api/v1/notes/add", {title: "x"}],
        ]) {
            const res = await request(app).post(path).set(headersFor(OUTSIDER))
                .send({...body, messageRef: message._id});
            expect(res.status).toBe(403);
        }
    });

    test("404 when the message does not exist", async () => {
        for (const messageRef of ["not-an-id", new mongoose.Types.ObjectId()]) {
            const res = await request(app).post("/user/api/v1/todos/add").set(headersFor(MEMBER))
                .send({todoTitle: "x", messageRef});
            expect(res.status).toBe(404);
        }
    });

    test("A normal to-do has no source", async () => {
        const res = await request(app).post("/user/api/v1/todos/add").set(headersFor(MEMBER))
            .send({todoTitle: "Plain to-do"});
        expect(res.status).toBe(201);
        expect(res.body.newTodo.source).toBeUndefined();
        await Todo.deleteOne({_id: res.body.newTodo._id});
    });
});
