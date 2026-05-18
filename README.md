# WebRTC Mesh Video Chat Application

## Overview
This is a production-ready, browser-based video chat application built with Next.js, TypeScript, and WebRTC. It allows up to 4 participants to join a secure, real-time digital room to communicate via video, audio, and text chat. 

By utilizing WebRTC's peer-to-peer capabilities alongside a custom Socket.IO signaling server, the application establishes direct connections between users, minimizing latency and eliminating the need for a central media routing server.

## Features
* **Multi-Peer Video Calling:** Supports up to 4 concurrent users in a single room.
* **Mesh Topology Architecture:** Every participant connects directly to every other participant, ensuring high-speed, decentralized communication.
* **Real-Time Text Chat:** Integrated chat panel allows users to broadcast messages to everyone in the room.
* **Media Controls:** Users can mute/unmute their microphone and turn their camera on/off with real-time UI updates for all peers.
* **Graceful Disconnection:** Automatically detects when a user leaves the room, cleans up their specific connection, and removes their video feed from the grid.
* **Fully Containerized:** Pre-configured with Docker and Docker Compose for guaranteed consistency across development and production environments, complete with automated health checks.

## Architecture & Technologies 
* **Frontend:** Next.js 14 (App Router), React, Tailwind CSS
* **Language:** TypeScript
* **Real-Time Communication Engine:** WebRTC (Web Real-Time Communication)
* **Signaling Server:** Node.js custom HTTP server with Socket.IO
* **Infrastructure:** Docker, Docker Compose
## Project Structure

```text
webrtc-video-chat/
├── .env.example                # Required environment variables template
├── docker-compose.yml          # Docker Compose configuration for multi-container deployment
├── Dockerfile                  # Instructions for building the Next.js container image
├── package.json                # Project dependencies and NPM scripts
├── postcss.config.js           # PostCSS configuration for Tailwind
├── README.md                   # Project documentation
├── server.ts                   # Custom Node.js server handling Next.js & Socket.IO signaling
├── tailwind.config.js          # Tailwind CSS configuration and theme settings
├── tsconfig.server.json        # TypeScript configuration specifically for server.ts
├── src/                        # Source code directory
│   └── app/                    # Next.js 14 App Router directory
│       ├── globals.css         # Global stylesheets and Tailwind directives
│       ├── layout.tsx          # Root HTML layout for the application
│       ├── page.tsx            # Landing page (Home) to generate new rooms
│       ├── api/                
│       │   └── health/         
│       │       └── route.ts    # Health check endpoint (/api/health) for Docker verification
│       └── room/               
│           └── [roomId]/       # Dynamic route folder for unique video chat rooms
│               └── page.tsx    # Core WebRTC logic, mesh topology, and 3-column chat UI
```
## Prerequisites
To run this application, you will need:
* [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed and running on your machine.
* (Optional) Node.js v18+ if you wish to run it natively without Docker.

## Environment Variables
This project requires environment variables to define network ports and STUN servers for NAT traversal. 

A `.env.example` file is provided in the root directory. When using Docker, the `docker-compose.yml` file automatically injects these required variables into the container, so no manual `.env` file creation is necessary for standard deployment.

## Setup & Installation (Docker)
This project is configured to run effortlessly using Docker.

1. **Clone or download the repository.**
2. **Open your terminal** and navigate to the project's root directory.
3. **Build and start the container** by running:
   ```bash
   docker-compose up --build -d
   ```
4. **Wait for the health check** (approximately 30 seconds) and verify the container is running successfully:
   ```bash
   docker-compose ps
   ```
   The status should read Up (healthy).
5. **Access the application** in your web browser at: http://localhost:3000

## How to Use & Test

1. Navigate to the homepage at http://localhost:3000.
2. Click the **Create New Room** button. You will be redirected to a unique room URL (e.g., /room/123e4567-e89b...).
3. Grant the browser permission to access your camera and microphone.
4. To simulate a multi-peer call: Copy the URL from your browser's address bar and open it in a new tab, a private/incognito window, or send it to a different device on your network.
5. Use the UI controls to test muting, pausing the camera, sending chat messages, and hanging up.



