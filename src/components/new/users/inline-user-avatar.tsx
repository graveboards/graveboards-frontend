import {MdPerson} from "react-icons/md";

interface InlineUserAvatarProps {
    avatarUrl?: string;
}

export const InlineUserAvatar = ({avatarUrl}: InlineUserAvatarProps) => (
    <span aria-hidden="true"
          className="flex size-4 shrink-0 items-center justify-center rounded-full bg-tertiary-200 bg-cover bg-center text-tertiary-600 dark:bg-tertiary-800 dark:text-tertiary-400"
          style={avatarUrl ? {backgroundImage: `url(${avatarUrl})`} : undefined}>
        {!avatarUrl && <MdPerson className="size-3"/>}
    </span>
);
