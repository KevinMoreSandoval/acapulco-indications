"use client";

import { useState } from "react";
import Image from "next/image";
import { UserRound } from "lucide-react";
import styles from "./avatar.module.css";

function getImageUrl(value?: string | null): string | null {
  if (!value) return null;
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  try { const url = new URL(value); return ["https:", "http:"].includes(url.protocol) ? url.href : null; }
  catch { return null; }
}

export default function Avatar({ name, imageUrl }: { name: string; imageUrl?: string | null }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const url = getImageUrl(imageUrl);
  const words = name.trim().split(/\s+/).filter(Boolean);
  const initials = [words[0], words.length > 1 ? words.at(-1) : undefined]
    .filter(Boolean).map(word => Array.from(word!)[0]).join("").toLocaleUpperCase("es");
  return (
    <span className={styles.avatar}>
      {url && failedUrl !== url
        ? <Image src={url} alt={`Foto de ${name}`} width={42} height={42} unoptimized referrerPolicy="no-referrer" onError={() => setFailedUrl(url)} />
        : <span className={styles.fallback} role="img" aria-label={`Avatar de ${name}`}>
            {initials || <UserRound size={22} aria-hidden="true" />}
          </span>}
    </span>
  );
}
