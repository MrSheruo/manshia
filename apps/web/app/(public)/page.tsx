"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Button } from "@/components/shadcn/button";
import { Card, CardContent } from "@/components/shadcn/card";
import { ShieldCheck, Zap, Users, ArrowRight, User } from "lucide-react";

gsap.registerPlugin(ScrollTrigger);

export default function HomePage() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      // Hero Animation
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

      tl.fromTo(
        ".hero-element",
        { y: 50, opacity: 0 },
        { y: 0, opacity: 1, duration: 1, stagger: 0.2 }
      );

      // Features Animation
      gsap.fromTo(
        ".feature-card",
        { y: 100, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.8,
          stagger: 0.2,
          scrollTrigger: {
            trigger: ".features-section",
            start: "top 80%",
          },
        }
      );
    }, containerRef);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={containerRef} className="flex flex-col min-h-screen">
      {/* Hero Section */}
      <section className="relative min-h-[90vh] flex items-center justify-center overflow-hidden bg-background">
        {/* Abstract Background Shapes */}
        <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -left-40 w-96 h-96 bg-primary/20 rounded-full blur-[100px] animate-pulse" />
          <div className="absolute top-1/2 right-0 w-80 h-80 bg-blue-500/10 rounded-full blur-[100px]" />
          <div className="absolute bottom-0 left-1/4 w-64 h-64 bg-purple-500/10 rounded-full blur-[100px]" />
        </div>

        <div className="container px-4 z-10 text-center mx-auto max-w-5xl">
          <h1 className="hero-element text-5xl md:text-7xl lg:text-8xl font-black tracking-tight mb-8">
            <span className="text-foreground inline-block mb-4">
              صوتك مسموع في
            </span>
            <br />
            <span className="text-transparent bg-clip-text bg-linear-to-r from-primary to-blue-600">
              المنشية
            </span>
          </h1>

          <p className="hero-element text-xl md:text-2xl text-muted-foreground mb-12 max-w-3xl mx-auto leading-relaxed">
            منصة رقمية متكاملة لتمكين المشاركة المجتمعية وإدارة الخدمات بشفافية
            وكفاءة.
          </p>

          <div className="hero-element flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Link href="/auth">
              <Button
                size="lg"
                className="text-lg h-14 px-8 rounded-full shadow-lg shadow-primary/20 hover:shadow-primary/40 transition-all hover:scale-105"
              >
                <User className="h-5 w-5" />
                سجل الدخول الان
              </Button>
            </Link>
            <Link href="/vote">
              <Button
                size="lg"
                variant="outline"
                className="text-lg h-14 px-8 rounded-full border-2 hover:bg-secondary transition-all"
              >
                الذهاب الي قائمة التصويت
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
