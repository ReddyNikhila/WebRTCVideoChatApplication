'use client';

import { useRouter } from 'next/navigation';
import { v4 as uuidv4 } from 'uuid';

export default function Home() {
  const router = useRouter();

  const createRoom = () => {
    const roomId = uuidv4();
    router.push(`/room/${roomId}`);
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-[#131f2f] to-[#11302b] text-white">
      <h1 className="text-4xl font-bold mb-8">WebRTC Mesh Video Chat</h1>
      <button 
        onClick={createRoom}
        className="px-8 py-4 bg-[#2b5a41] hover:bg-[#32694d] border border-[#3f845f] rounded-xl font-semibold transition-all shadow-lg"
      >
        Create New Room
      </button>
    </main>
  );
}