import { apiEnabled } from './apiClient.js';
let socketInstance=null;
export async function connectSocket(token){if(!apiEnabled())return null;const {io}=await import('socket.io-client');if(socketInstance)return socketInstance;socketInstance=io('/',{path:'/socket.io',auth:{token},transports:['websocket','polling'],reconnection:true});return socketInstance;}
export function disconnectSocket(){if(socketInstance){socketInstance.removeAllListeners();socketInstance.disconnect();socketInstance=null;}}
