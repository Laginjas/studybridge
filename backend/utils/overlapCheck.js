function timeToMinutes(time){
    const hour = Number(time.split(":")[0]);
    const minute = Number(time.split(":")[1]);

    return hour*60 + minute;
}

export function checkOverlap(startTime1, durationMinutes1, startTime2, durationMinutes2){

    const first_start = timeToMinutes(startTime1);
    const first_end = first_start + durationMinutes1;

    const second_start = timeToMinutes(startTime2);
    const second_end = second_start + durationMinutes2;

    return (first_start < second_end && second_start < first_end);
}