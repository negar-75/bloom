import { useState, type FormEvent } from 'react';
import { ArrowDownRight, ArrowUpRight, BookOpen, Check, ChevronRight, CirclePlus, Flower2, Leaf, Menu, Plus, Sparkles, Sprout, Sun, TrendingUp, X } from 'lucide-react';
import './prototype.css';

type Category = 'Body' | 'Mind' | 'Growth' | 'Relationships' | 'Personal';
type Goal = { id: string; title: string; category: Category; progress: number; target: number; unit: string; tone: string };
type Tab = 'Garden' | 'Insights' | 'Reflect';

const categories: Category[] = ['Body', 'Mind', 'Growth', 'Relationships', 'Personal'];
const starter: Goal[] = [
  { id: 'a', title: 'Move with intention', category: 'Body', progress: 5, target: 8, unit: 'sessions', tone: 'moss' },
  { id: 'b', title: 'Make space to read', category: 'Mind', progress: 3, target: 6, unit: 'chapters', tone: 'blush' },
  { id: 'c', title: 'Learn something new', category: 'Growth', progress: 2, target: 5, unit: 'hours', tone: 'citrus' },
];
const bars = [34, 52, 43, 76, 62, 88, 55];

function BotanicalMark({ kind = 0 }: { kind?: number }) {
  return <svg className={'cp-botanical cp-botanical-' + kind} viewBox="0 0 160 170" fill="none" aria-hidden="true">
    <path d="M78 157C76 128 83 105 78 82C75 65 67 52 54 41" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round"/>
    <path d="M79 119C99 109 111 94 116 73" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
    <path d="M76 141C56 131 42 113 37 96" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
    <path d="M80 91C92 72 92 49 81 30" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/>
    <path className="cp-leaf cp-leaf-one" d="M55 43C32 40 22 22 28 8C50 10 63 23 55 43Z" fill="currentColor" opacity=".92"/>
    <path className="cp-leaf cp-leaf-two" d="M114 76C119 54 140 44 153 53C149 75 132 87 114 76Z" fill="currentColor" opacity=".7"/>
    <path className="cp-leaf cp-leaf-three" d="M39 98C17 101 5 88 8 71C29 68 43 80 39 98Z" fill="currentColor" opacit...[truncated]