import Swal from 'sweetalert2';
import withReactContent from 'sweetalert2-react-content';

const MySwal = withReactContent(Swal);

export const showSuccess = (title: string, text?: string) => {
    return MySwal.fire({
        icon: 'success',
        title,
        text,
        timer: 1500,
        showConfirmButton: false,
        customClass: {
            popup: 'rounded-2xl',
        }
    });
};

export const showError = (title: string, text?: string) => {
    return MySwal.fire({
        icon: 'error',
        title,
        text,
        confirmButtonColor: '#d33',
        customClass: {
            popup: 'rounded-2xl',
            confirmButton: 'rounded-lg px-4 py-2'
        }
    });
};

export const showConfirm = async (title: string, text: string) => {
    const result = await MySwal.fire({
        title,
        text,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'Yes, delete it!',
        customClass: {
            popup: 'rounded-2xl',
            confirmButton: 'rounded-lg px-4 py-2',
            cancelButton: 'rounded-lg px-4 py-2'
        }
    });
    return result.isConfirmed;
};

export default MySwal;
