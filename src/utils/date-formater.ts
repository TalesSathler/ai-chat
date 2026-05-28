import dayjs from "dayjs";

export const formatDate = (date: string) => dayjs(date).local().format("MM/DD/YYYY HH:mm")