import io from 'socket.io-client';
import { SOCKET_URL } from './constants';
export const createSocketConnection = () => {
    return io(SOCKET_URL, {
        path: '/devconnect/socket.io/',
        withCredentials: true,
        transports: ['websocket'],
    });
};