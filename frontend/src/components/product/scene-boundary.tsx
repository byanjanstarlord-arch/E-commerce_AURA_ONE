"use client";
import { Component, type ReactNode } from "react";
import { LampFallback } from "../lamp-fallback";

export class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    return this.state.failed ? <div className="scene-fallback"><LampFallback/><p>3D preview unavailable. Explore every detail below.</p></div> : this.props.children;
  }
}
