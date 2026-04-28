import React from 'react';
import { Avatar } from '@mui/material';
import { getAnimalAvatarById } from '../../data/animalAvatars';

const AnimalAvatar = ({ avatarId, name = '', size = 36, sx = {} }) => {
  const animal = getAnimalAvatarById(avatarId);

  if (!animal) {
    return (
      <Avatar
        sx={{
          width: size,
          height: size,
          bgcolor: 'primary.main',
          color: '#fff',
          fontWeight: 700,
          ...sx,
        }}
      >
        {name?.charAt(0)?.toUpperCase() || '?'}
      </Avatar>
    );
  }

  return (
    <Avatar
      sx={{
        width: size,
        height: size,
        fontSize: size * 0.52,
        background: `linear-gradient(135deg, ${animal.colors[0]}, ${animal.colors[1]})`,
        boxShadow: '0 10px 24px rgba(76, 97, 133, 0.18)',
        ...sx,
      }}
    >
      {animal.emoji}
    </Avatar>
  );
};

export default AnimalAvatar;
