import type { Metadata } from "next";
import type { ReactNode } from "react";
import ClientProviders from "@/components/ClientProviders";
import "./globals.css";

export const metadata: Metadata = {
  title: "StreamLens - 浏览器视频处理引擎",
  description: "基于 Next.js + WebAssembly (FFmpeg.wasm) 打造的浏览器前端视频处理引擎，支持无服务端参与的视频剪辑、滤镜实时预览及多轨道合成。",
};

interface RootLayoutProps {
  children: ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="zh-CN">
      <body
        className="antialiased font-sans bg-gray-950 text-white"
      >
        <ClientProviders>
          {children}
        </ClientProviders>
      </body>
    </html>
  );
}
