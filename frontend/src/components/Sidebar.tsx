import { Box, useTheme } from '@mui/material';
import NodeCard from './NodeCard';
import { NODE_TYPES } from '../types';

const Sidebar = () => {
  const theme = useTheme();
  const { width, background, borderColor } = theme.sidebar;

  return (
    <Box
      sx={{
        width: width,
        height: '100%',
        p: 2,
        background: background,
        borderRight: '1px solid',
        borderColor: borderColor,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        gap: 2,
      }}
    >
      {NODE_TYPES.map((type) => (
        <NodeCard key={type} type={type} />
      ))}
    </Box>
  );
};

export default Sidebar;
