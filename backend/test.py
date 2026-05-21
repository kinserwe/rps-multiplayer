import subprocess
from pathlib import Path


def compress_all_videos(folder="D:/bal", ext=[".mov"]):
    folder_path = Path(folder)

    if not folder_path.exists():
        print(f"❌ Папка не существует: {folder}")
        return

    videos = list(folder_path.glob(f"*{ext[0]}"))
    for e in ext[1:]:
        videos.extend(folder_path.glob(f"*{e}"))

    if not videos:
        print("Видео не найдены")
        return

    print(f"Найдено видео: {len(videos)}")
    for v in videos:
        print(f"  - {v.name}")

    for input_path in videos:
        # Явно указываем .mp4 вместо использования исходного расширения
        output_path = (
            input_path.parent / f"{input_path.stem}_1080p60.mp4"
        )  # ← ЗДЕСЬ ИЗМЕНЕНИЕ

        cmd = [
            "ffmpeg",
            "-i",
            str(input_path),
            "-vf",
            "scale=1920:1080",  # программное масштабирование
            "-c:v",
            "libx264",  # программный H.264
            "-crf",
            "23",
            "-preset",
            "medium",
            "-profile:v",
            "high",
            "-level",
            "4.1",
            "-pix_fmt",
            "yuv420p",
            "-c:a",
            "aac",
            "-b:a",
            "192k",
            "-movflags",
            "+faststart",
            "-y",
            str(output_path),
        ]

        print(f"\n🎬 {input_path.name} → {output_path.name}")  # Добавил для ясности

        result = subprocess.run(cmd)

        if result.returncode == 0 and output_path.exists():
            old_mb = input_path.stat().st_size / (1024**2)
            new_mb = output_path.stat().st_size / (1024**2)
            saved = (1 - new_mb / old_mb) * 100
            print(f"   {old_mb:.1f}МБ → {new_mb:.1f}МБ (🔽 {saved:.1f}%)")
        else:
            print(f"❌ Ошибка при обработке {input_path.name}")


# Запуск
compress_all_videos()
