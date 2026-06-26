let io;

export function setSocketServer(server) {
  io = server;
}

export function publishAuctionUpdate(auction) {
  if (!io) return;
  io.to(`auction:${auction.id}`).emit("auctionUpdated", auction);
}

export function publishBidRejected(socket, message) {
  if (!socket) return;
  socket.emit("bidRejected", { message });
}
