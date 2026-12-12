$ErrorActionPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)

$os = Get-CimInstance Win32_OperatingSystem
$cs = Get-CimInstance Win32_ComputerSystem
$cpu = Get-CimInstance Win32_Processor | Select-Object -First 1
$gpu = Get-CimInstance Win32_VideoController | Select-Object -First 1
$battery = Get-CimInstance Win32_Battery | Select-Object -First 1
$totalRam = [math]::Round($cs.TotalPhysicalMemory / 1GB, 1)
$freeRam = [math]::Round($os.FreePhysicalMemory / 1MB, 1)
$pct = if ($totalRam) { [math]::Round(($totalRam - $freeRam) / $totalRam * 100) } else { 0 }
$uptime = (Get-Date) - $os.LastBootUpTime

$disks = @(Get-CimInstance Win32_LogicalDisk -Filter 'DriveType=3' | ForEach-Object {
    [pscustomobject]@{
        name  = "$($_.DeviceID) Free"
        value = "$([math]::Round($_.FreeSpace / 1GB)) / $([math]::Round($_.Size / 1GB)) GB"
    }
})

[pscustomobject]@{
    os      = if ([int]$os.BuildNumber -ge 22000) { 'Windows 11' } else { 'Windows 10' }
    cpu     = "$($cpu.Name)".Trim()
    gpu     = "$($gpu.Name)".Trim()
    ram     = "$freeRam GB free / $totalRam GB ($pct%)"
    display = "$($gpu.CurrentHorizontalResolution)x$($gpu.CurrentVerticalResolution) | $($gpu.CurrentRefreshRate) Hz"
    battery = if ($battery) { "$($battery.EstimatedChargeRemaining)%" } else { '-' }
    kernel  = "$($os.Version)"
    uptime  = "$([math]::Floor($uptime.TotalHours))h $($uptime.Minutes)m"
    local   = Get-Date -Format 'MM-dd HH:mm'
    disks   = $disks
} | ConvertTo-Json -Depth 4 -Compress
