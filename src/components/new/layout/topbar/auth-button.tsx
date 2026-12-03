"use client";

import ProfileButton from "@/components/new/layout/topbar/profile-button";
import LoginButton from "@/components/new/layout/topbar/login-button";
import {useAuth} from "@/context/auth-context";

const AuthButton = () => {
    const {isAuthenticated} = useAuth();

    return isAuthenticated ? <ProfileButton/> : <LoginButton/>;
};

export default AuthButton;
