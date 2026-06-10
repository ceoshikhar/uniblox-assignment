import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import { CouponBanner } from "@/components/coupon-banner";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
    title: "Uniblox Assignment",
    description: "Uniblox Assignment",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en">
            <body>
                <Suspense fallback={null}>
                    <CouponBanner />
                </Suspense>
                <SiteHeader />
                {children}
            </body>
        </html>
    );
}
