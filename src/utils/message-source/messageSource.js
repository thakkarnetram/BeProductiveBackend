const mongoose = require("mongoose");
const Message = require("../../models/Message");
const Channel = require("../../models/Channel");
const CustomError = require("../error-handlers/customError");

// Builds the "source" of a note / to-do saved from a chat message.
// Everything is read from the DB, so a user can only link messages from channels they belong to.
exports.getMessageSource = async (messageRef, userId) => {
    if (!mongoose.isValidObjectId(messageRef)) {
        throw new CustomError("Message not found", 404);
    }
    const message = await Message.findById(messageRef);
    const channel = message && mongoose.isValidObjectId(message.channel)
        ? await Channel.findById(message.channel)
        : null;
    if (!channel) {
        throw new CustomError("Message not found", 404);
    }
    const isMember = channel.admin === userId || channel.members.includes(userId);
    if (!isMember) {
        throw new CustomError("You are not a member of this channel", 403);
    }
    return {
        messageRef: message._id,
        sentBy: message.sentBy,
        channelRef: channel._id,
        channelName: channel.channelName,
        workspaceRef: channel.workspace?._id,
        workspaceName: channel.workspace?.workspaceName,
    };
};
