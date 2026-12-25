import { Service, signal } from '@angular/core';
import { Socket, io} from 'socket.io-client';
import { environment } from '../../environments/environment';

export interface SlotEvent{
    slotId : string;
    tutorId : string;
}

@Service()
export class SocketService {
    private readonly socket : Socket = io(environment.socketUrl);

    readonly SlotBooked = signal<SlotEvent | null>(null);
    readonly SlotFreed = signal<SlotEvent | null>(null);

    constructor(){
        this.socket.on('slot:booked', (payload : SlotEvent) =>{
            this.SlotBooked.set(payload);
        });

        this.socket.on('slot:freed', (payload : SlotEvent) => {
            this.SlotFreed.set(payload);
        });
    }












}
