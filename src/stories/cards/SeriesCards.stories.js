import MockCollection, { StoryFrame } from './MockCollection';
import { MOCK_CARDS, RETURNING_CARDS } from './mockCards';

export default {
    title: 'Cards/Series',
};

const phone = { viewport: { value: 'phone', isRotated: false } };

const Section = ({ label, children }) => (
    <section className="mb-10">
        <h3 className="mb-3 text-xs font-medium text-slate-500 dark:text-slate-400">{label}</h3>
        {children}
    </section>
);

export const Poster = {
    name: 'Poster',
    render: () => (
        <StoryFrame
            title="Poster"
            caption="Default My Collection view. One chip on the image (status, or the announced season once you're caught up) and a thin progress line. Next episode and rating under the title; +1 and ⋯ (status, rating, tracker, edit, remove)."
        >
            <MockCollection items={MOCK_CARDS} layout="vertical" />
        </StoryFrame>
    ),
};

export const List = {
    name: 'List',
    render: () => (
        <StoryFrame
            title="List"
            caption="Third layout next to Poster and Wide. Columns drop out as the window gets narrower."
        >
            <MockCollection items={MOCK_CARDS} layout="list" />
        </StoryFrame>
    ),
};

export const Wide = {
    name: 'Wide',
    render: () => (
        <StoryFrame title="Wide" caption="The previous card, kept as the Wide layout: every control on the card.">
            <MockCollection items={MOCK_CARDS} layout="wide" />
        </StoryFrame>
    ),
};

export const Returning = {
    name: 'Returning',
    render: () => (
        <StoryFrame
            title="Returning"
            caption="Series with an announced season that doesn't count yet: with a date, with no date (TBA), and one whose premiere is out but episode 2 isn't (“airing”)."
        >
            <Section label="Poster (chip on the poster)">
                <MockCollection items={RETURNING_CARDS} layout="vertical" />
            </Section>
            <Section label="List (“next” column; on phones in the status line)">
                <MockCollection items={RETURNING_CARDS} layout="list" />
            </Section>
            <Section label="Wide (badge under the progress bar)">
                <MockCollection items={RETURNING_CARDS} layout="wide" />
            </Section>
        </StoryFrame>
    ),
};

export const ReadOnly = {
    name: 'Read-only (profile)',
    render: () => (
        <StoryFrame title="Someone else's collection" caption="No +1 and no ⋯; the poster doesn't open the tracker.">
            <Section label="Poster">
                <MockCollection items={MOCK_CARDS.slice(0, 6)} layout="vertical" isOwner={false} />
            </Section>
            <Section label="List">
                <MockCollection items={MOCK_CARDS.slice(0, 6)} layout="list" isOwner={false} />
            </Section>
        </StoryFrame>
    ),
};

export const PhonePoster = {
    name: 'Phone · Poster',
    globals: phone,
    render: Poster.render,
};

export const PhoneList = {
    name: 'Phone · List',
    globals: phone,
    render: List.render,
};

export const PhoneWide = {
    name: 'Phone · Wide',
    globals: phone,
    render: Wide.render,
};
