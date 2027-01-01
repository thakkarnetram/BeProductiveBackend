// Where a note / to-do came from, when it was saved from a chat message.
// Names are copied so the label still works if the channel or workspace is deleted later.
module.exports = {
  messageRef: {
    type: String,
    ref: "messages",
  },
  sentBy: {
    type: String,
  },
  channelRef: {
    type: String,
    ref: "channels",
  },
  channelName: {
    type: String,
  },
  workspaceRef: {
    type: String,
    ref: "Workspace",
  },
  workspaceName: {
    type: String,
  },
  // true once the user has sorted it, so the app stops asking about it
  reviewed: {
    type: Boolean,
  },
};
