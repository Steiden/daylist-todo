import type { Metadata } from "next";
import type { ReactNode } from "react";

import "./globals.css";

export const metadata: Metadata = {
	title: "Daylist — список задач",
	description: "Простой и удобный список задач. Планируйте дела и следите за прогрессом.",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
	return (
		<html lang="ru">
			<body>{children}</body>
		</html>
	);
}
