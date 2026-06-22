package com.ecovision.domain.user;

public enum UserRole {
    STUDENT,
    FACULTY,
    SUSTAINABILITY_OFFICER,
    ADMIN;

    public boolean hasEqualOrHigherPrivilegeThan(UserRole other) {
        return this.ordinal() >= other.ordinal();
    }
}
