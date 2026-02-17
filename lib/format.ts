import ms from 'ms'

export function formatBytes(bytes: number, decimals = 0) {
    if (bytes === 0) return '0 Bytes'

    const k = 1024
    const dm = decimals < 0 ? 0 : decimals
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB']

    const i = Math.floor(Math.log(bytes) / Math.log(k))

    return `${Number.parseFloat((bytes / k ** i).toFixed(dm))} ${sizes[i]}`
}

export function formatNumber(number: number) {
    if (number < 1000) return number
    if (number < 1000000) return (number / 1000).toFixed(0) + ' K'
    return (number / 1000000).toFixed(0) + ' M'
}

export function formatDate(date: string) {
    const currentDate = new Date()
    const targetDate = new Date(date)

    const diffInMs = Math.floor(currentDate.getTime() - targetDate.getTime())

    if (diffInMs < ms('10s')) {
        return 'just now'
    }

    if (diffInMs < ms('1m')) {
        return `${Math.floor(diffInMs / 1000)} seconds ago`
    }

    if (diffInMs < ms('1h')) {
        const minutes = Math.floor(diffInMs / ms('1m'))
        return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'} ago`
    }

    if (diffInMs < ms('1d')) {
        const hours = Math.floor(diffInMs / ms('1h'))
        return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`
    }

    return new Date(date).toLocaleString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
    })
}

export function formatDurationShort(milliseconds: number) {
    if (!milliseconds || milliseconds < 0) return '0 ms'
    if (milliseconds < 1000) return `${Math.floor(milliseconds)} ms`
    const seconds = milliseconds / 1000
    if (seconds < 60) return `${Number(seconds.toFixed(1))} s`
    const minutes = seconds / 60
    if (minutes < 60) return `${Number(minutes.toFixed(1))} m`
    const hours = minutes / 60
    return `${Number(hours.toFixed(1))} h`
}
