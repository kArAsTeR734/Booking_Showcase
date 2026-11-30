'use client';

import { ChevronDown, LogOut, UserRound } from 'lucide-react';
import { DropdownMenu } from 'radix-ui';
import { Button } from '@/shared/ui';
import styles from './rental-profile-menu.module.css';

export type RentalProfile = { name: string; onLogout: () => void };

export function RentalProfileMenu({ name, onLogout }: RentalProfile) {
    return (
        <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
                <Button
                    variant="ghost"
                    size="sm"
                    className={styles.trigger}
                    aria-label={`Профиль: ${name}`}
                >
                    <UserRound aria-hidden />
                    <span className={styles.name}>{name}</span>
                    <ChevronDown aria-hidden />
                </Button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
                <DropdownMenu.Content className={styles.menu} align="end" sideOffset={8}>
                    <DropdownMenu.Item className={styles.item} onSelect={onLogout}>
                        <LogOut size={17} aria-hidden /> Выйти
                    </DropdownMenu.Item>
                </DropdownMenu.Content>
            </DropdownMenu.Portal>
        </DropdownMenu.Root>
    );
}
